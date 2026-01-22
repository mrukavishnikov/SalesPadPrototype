import { Request, Response, NextFunction } from 'express';
import { MessageService, createAIService, AIServiceInterface } from '../../services';
import { Storage } from '../../storage';
import { InMemoryQueue } from '../../queue';
import { MessageDirection } from '../../models/message.model';
import { JobType } from '../../models/job.model';
import { EventType } from '../../models/event.model';
import { eventEmitter } from '../../events';
import { ValidationError, NotFoundError } from '../middleware/errorHandler';

export class AIController {
  private messageService: MessageService;
  private storage: Storage;
  private queue: InMemoryQueue;
  private aiService: AIServiceInterface;

  constructor(storage: Storage, queue: InMemoryQueue) {
    this.storage = storage;
    this.queue = queue;
    this.messageService = new MessageService(storage);
    this.aiService = createAIService();
  }

  generateAndQueueReply = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { leadId } = req.body;

      // Validation
      if (!leadId) {
        throw new ValidationError('Lead ID is required');
      }

      const lead = await this.storage.getLead(leadId);
      if (!lead) {
        throw new NotFoundError('Lead not found');
      }

      const messages = await this.storage.getMessagesByLead(leadId);
      const lastInbound = messages
        .filter(m => m.direction === MessageDirection.INBOUND)
        .pop();

      if (!lastInbound) {
        throw new ValidationError('No inbound message to reply to');
      }

      // Generate AI reply
      const aiReplyContent = await this.aiService.generateReply({
        lead,
        messages,
        lastInboundMessage: lastInbound
      });

      // Determine subject line
      const existingSubject = messages.find(m => m.content.subject)?.content.subject;
      const subject = existingSubject ? `Re: ${existingSubject}` : undefined;

      // Create outbound message
      const message = await this.messageService.createOutbound({
        leadId,
        channel: lastInbound.channel,
        content: { body: aiReplyContent, subject },
        metadata: { aiGenerated: true }
      });

      // Emit AI reply generated event
      await eventEmitter.emit(EventType.AI_REPLY_GENERATED, {
        entityId: message.id,
        payload: { leadId, contentLength: aiReplyContent.length }
      });

      // Queue for sending
      const job = await this.queue.addJob({
        type: JobType.AI_REPLY,
        payload: { leadId, messageId: message.id }
      });

      // Update message with job reference
      await this.messageService.updateMetadata(message.id, { jobId: job.id });

      res.status(202).json({
        success: true,
        data: {
          message,
          generatedContent: aiReplyContent,
          jobId: job.id
        },
        message: 'AI reply generated and queued for delivery'
      });
    } catch (error) {
      next(error);
    }
  };
}
