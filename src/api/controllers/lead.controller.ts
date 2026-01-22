import { Request, Response, NextFunction } from 'express';
import { LeadService, MessageService } from '../../services';
import { Storage } from '../../storage';
import { ValidationError, NotFoundError } from '../middleware/errorHandler';

export class LeadController {
  private leadService: LeadService;
  private messageService: MessageService;
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
    this.leadService = new LeadService(storage);
    this.messageService = new MessageService(storage);
  }

  createLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, email, phone, metadata } = req.body;

      // Validation
      if (!name) {
        throw new ValidationError('Name is required');
      }

      if (!email && !phone) {
        throw new ValidationError('At least one contact method (email or phone) is required');
      }

      if (email && !this.isValidEmail(email)) {
        throw new ValidationError('Invalid email format');
      }

      const lead = await this.leadService.create({ name, email, phone, metadata });

      res.status(201).json({
        success: true,
        data: lead
      });
    } catch (error) {
      next(error);
    }
  };

  getLeadWithDetails = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const lead = await this.storage.getLead(id);
      if (!lead) {
        throw new NotFoundError('Lead not found');
      }

      const [messages, jobs, events] = await Promise.all([
        this.storage.getMessagesByLead(id),
        this.storage.getJobsByLead(id),
        this.storage.getEventsByEntity('lead', id)
      ]);

      // Also get message-related events
      const messageEvents = await Promise.all(
        messages.map(m => this.storage.getEventsByEntity('message', m.id))
      );

      // Flatten and combine events
      const allEvents = [...events, ...messageEvents.flat()]
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      res.json({
        success: true,
        data: {
          lead,
          messages: messages.sort((a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime()
          ),
          jobs: jobs.sort((a, b) =>
            b.createdAt.getTime() - a.createdAt.getTime()
          ),
          events: allEvents
        }
      });
    } catch (error) {
      next(error);
    }
  };

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
