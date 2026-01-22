import { Storage } from './index';
import { Lead } from '../models/lead.model';
import { Message } from '../models/message.model';
import { Job, JobStatus } from '../models/job.model';
import { Event } from '../models/event.model';

export class MemoryStore implements Storage {
  private leads: Map<string, Lead> = new Map();
  private messages: Map<string, Message> = new Map();
  private jobs: Map<string, Job> = new Map();
  private events: Event[] = [];

  // Leads
  async createLead(lead: Lead): Promise<Lead> {
    this.leads.set(lead.id, lead);
    return lead;
  }

  async getLead(id: string): Promise<Lead | null> {
    return this.leads.get(id) || null;
  }

  async updateLead(id: string, updates: Partial<Lead>): Promise<Lead | null> {
    const lead = this.leads.get(id);
    if (!lead) return null;

    const updated = { ...lead, ...updates, updatedAt: new Date() };
    this.leads.set(id, updated);
    return updated;
  }

  async getAllLeads(): Promise<Lead[]> {
    return Array.from(this.leads.values());
  }

  // Messages
  async createMessage(message: Message): Promise<Message> {
    this.messages.set(message.id, message);
    return message;
  }

  async getMessage(id: string): Promise<Message | null> {
    return this.messages.get(id) || null;
  }

  async getMessagesByLead(leadId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(m => m.leadId === leadId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async updateMessage(id: string, updates: Partial<Message>): Promise<Message | null> {
    const message = this.messages.get(id);
    if (!message) return null;

    const updated = { ...message, ...updates };
    this.messages.set(id, updated);
    return updated;
  }

  // Jobs
  async createJob(job: Job): Promise<Job> {
    this.jobs.set(job.id, job);
    return job;
  }

  async getJob(id: string): Promise<Job | null> {
    return this.jobs.get(id) || null;
  }

  async getJobsByLead(leadId: string): Promise<Job[]> {
    return Array.from(this.jobs.values())
      .filter(j => j.payload.leadId === leadId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<Job | null> {
    const job = this.jobs.get(id);
    if (!job) return null;

    const updated = { ...job, ...updates };
    this.jobs.set(id, updated);
    return updated;
  }

  async getPendingJobs(): Promise<Job[]> {
    const now = new Date();
    return Array.from(this.jobs.values())
      .filter(j =>
        j.status === JobStatus.PENDING ||
        (j.status === JobStatus.RETRYING && j.nextRetryAt && j.nextRetryAt <= now)
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  // Events
  async createEvent(event: Event): Promise<Event> {
    this.events.push(event);
    return event;
  }

  async getEventsByEntity(entityType: string, entityId: string): Promise<Event[]> {
    return this.events
      .filter(e => e.entityType === entityType && e.entityId === entityId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async getAllEvents(): Promise<Event[]> {
    return [...this.events].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
}
