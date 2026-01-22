import { Request, Response, NextFunction } from 'express';
import { MessageService, LeadService } from '../../services';
import { Storage } from '../../storage';
import { InMemoryQueue } from '../../queue';
import { MessageChannel } from '../../models/message.model';
import { LeadStatus } from '../../models/lead.model';
import { JobType } from '../../models/job.model';
import { ValidationError, NotFoundError } from '../middleware/errorHandler';

export class MessageController {
  private messageService: MessageService;
  private leadService: LeadService;
  private storage: Storage;
  private queue: InMemoryQueue;

  constructor(storage: Storage, queue: InMemoryQueue) {
    this.storage = storage;
    this.queue = queue;
    this.messageService = new MessageService(storage);
    this.leadService = new LeadService(storage);
  }

  sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { leadId, channel = 'email', subject, body } = req.body;

      // Validation
      if (!leadId) {
        throw new ValidationError('Lead ID is required');
      }

      if (!body) {
        throw new ValidationError('Message body is required');
      }

      // Validate lead exists
      const lead = await this.storage.getLead(leadId);
      if (!lead) {
        throw new NotFoundError('Lead not found');
      }

      // Create message record
      const message = await this.messageService.createOutbound({
        leadId,
        channel: channel as MessageChannel,
        content: { subject, body }
      });

      // Queue the job
      const jobType = channel === 'sms' ? JobType.SEND_SMS : JobType.SEND_EMAIL;
      const job = await this.queue.addJob({
        type: jobType,
        payload: { leadId, messageId: message.id, channel }
      });

      // Update message with job reference
      await this.messageService.updateMetadata(message.id, { jobId: job.id });

      res.status(202).json({
        success: true,
        data: { message, jobId: job.id },
        message: 'Message queued for delivery'
      });
    } catch (error) {
      next(error);
    }
  };

  receiveReply = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { leadId, body, channel = 'email' } = req.body;

      // Validation
      if (!leadId) {
        throw new ValidationError('Lead ID is required');
      }

      if (!body) {
        throw new ValidationError('Reply body is required');
      }

      // Validate lead exists
      const lead = await this.storage.getLead(leadId);
      if (!lead) {
        throw new NotFoundError('Lead not found');
      }

      // Create inbound message
      const message = await this.messageService.createInbound({
        leadId,
        channel: channel as MessageChannel,
        content: { body }
      });

      // Update lead status
      await this.leadService.updateStatus(leadId, LeadStatus.REPLIED);

      res.status(201).json({
        success: true,
        data: message,
        message: 'Reply recorded'
      });
    } catch (error) {
      next(error);
    }
  };
}
