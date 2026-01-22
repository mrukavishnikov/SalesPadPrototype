import { Lead } from '../models/lead.model';
import { Message } from '../models/message.model';
import { Job } from '../models/job.model';
import { Event } from '../models/event.model';

// PRODUCTION: Replace with database adapter:
// - PostgreSQL with Prisma ORM
// - MongoDB with Mongoose
// - Redis for caching layer

export interface Storage {
  // Leads
  createLead(lead: Lead): Promise<Lead>;
  getLead(id: string): Promise<Lead | null>;
  updateLead(id: string, updates: Partial<Lead>): Promise<Lead | null>;
  getAllLeads(): Promise<Lead[]>;

  // Messages
  createMessage(message: Message): Promise<Message>;
  getMessage(id: string): Promise<Message | null>;
  getMessagesByLead(leadId: string): Promise<Message[]>;
  updateMessage(id: string, updates: Partial<Message>): Promise<Message | null>;

  // Jobs
  createJob(job: Job): Promise<Job>;
  getJob(id: string): Promise<Job | null>;
  getJobsByLead(leadId: string): Promise<Job[]>;
  updateJob(id: string, updates: Partial<Job>): Promise<Job | null>;
  getPendingJobs(): Promise<Job[]>;

  // Events
  createEvent(event: Event): Promise<Event>;
  getEventsByEntity(entityType: string, entityId: string): Promise<Event[]>;
  getAllEvents(): Promise<Event[]>;
}

export { MemoryStore } from './memory.store';
