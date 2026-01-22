import { Lead, LeadStatus, CreateLeadDTO } from '../models/lead.model';
import {
  Message,
  MessageStatus,
  MessageDirection,
  MessageChannel
} from '../models/message.model';
import { Storage } from '../storage';
import { eventEmitter } from '../events';
import { EventType } from '../models/event.model';
import { generateId } from '../utils/id-generator';
import { config } from '../config';

// =============================================================================
// LEAD SERVICE
// =============================================================================

export class LeadService {
  constructor(private storage: Storage) {}

  async create(dto: CreateLeadDTO): Promise<Lead> {
    const lead: Lead = {
      id: generateId(),
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      status: LeadStatus.NEW,
      metadata: dto.metadata,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await this.storage.createLead(lead);

    await eventEmitter.emit(EventType.LEAD_CREATED, {
      entityId: lead.id,
      payload: { name: lead.name, email: lead.email, phone: lead.phone }
    });

    return lead;
  }

  async getById(id: string): Promise<Lead | null> {
    return this.storage.getLead(id);
  }

  async updateStatus(id: string, status: LeadStatus): Promise<Lead | null> {
    const lead = await this.storage.getLead(id);
    if (!lead) return null;

    const previousStatus = lead.status;
    const updated = await this.storage.updateLead(id, { status });

    if (updated && previousStatus !== status) {
      await eventEmitter.emit(EventType.LEAD_STATUS_CHANGED, {
        entityId: id,
        payload: { previousStatus, newStatus: status }
      });
    }

    return updated;
  }
}

// =============================================================================
// MESSAGE SERVICE
// =============================================================================

export class MessageService {
  constructor(private storage: Storage) {}

  async createOutbound(data: {
    leadId: string;
    channel: MessageChannel;
    content: { subject?: string; body: string };
    metadata?: Record<string, unknown>;
  }): Promise<Message> {
    const message: Message = {
      id: generateId(),
      leadId: data.leadId,
      direction: MessageDirection.OUTBOUND,
      channel: data.channel,
      status: MessageStatus.QUEUED,
      content: data.content,
      metadata: data.metadata,
      createdAt: new Date()
    };

    await this.storage.createMessage(message);

    await eventEmitter.emit(EventType.MESSAGE_QUEUED, {
      entityId: message.id,
      payload: { leadId: data.leadId, direction: 'outbound', channel: data.channel }
    });

    return message;
  }

  async createInbound(data: {
    leadId: string;
    channel: MessageChannel;
    content: { subject?: string; body: string };
  }): Promise<Message> {
    const message: Message = {
      id: generateId(),
      leadId: data.leadId,
      direction: MessageDirection.INBOUND,
      channel: data.channel,
      status: MessageStatus.DELIVERED,
      content: data.content,
      createdAt: new Date()
    };

    await this.storage.createMessage(message);

    await eventEmitter.emit(EventType.REPLY_RECEIVED, {
      entityId: message.id,
      payload: { leadId: data.leadId, channel: data.channel }
    });

    return message;
  }

  async getByLeadId(leadId: string): Promise<Message[]> {
    return this.storage.getMessagesByLead(leadId);
  }

  async updateStatus(id: string, status: MessageStatus): Promise<Message | null> {
    return this.storage.updateMessage(id, { status });
  }

  async updateMetadata(id: string, metadata: Record<string, unknown>): Promise<Message | null> {
    const message = await this.storage.getMessage(id);
    if (!message) return null;

    return this.storage.updateMessage(id, {
      metadata: { ...message.metadata, ...metadata }
    });
  }
}

// =============================================================================
// AI SERVICE
// PRODUCTION: Use LangChain + LangGraph for complex multi-step AI workflows
// =============================================================================

export interface ReplyContext {
  lead: Lead;
  messages: Message[];
  lastInboundMessage: Message;
}

export interface AIServiceInterface {
  generateReply(context: ReplyContext): Promise<string>;
}

// Mock implementation for prototype
// PRODUCTION: Integrate with OpenAI/Anthropic API via LangChain
class MockAIService implements AIServiceInterface {
  private templates = [
    "Hi {name}, thanks for your reply! I'd love to discuss this further. When would be a good time for a quick 15-minute call this week?",
    "That's a great question, {name}. Our solution helps teams save an average of 10 hours per week. Would you like to see a quick demo?",
    "I appreciate you getting back to me, {name}! Based on what you mentioned, I think we can definitely help. What's the best way to continue?",
    "Thanks for the interest, {name}! I'd recommend we schedule a brief call. How does your calendar look this week?",
    "Great to hear from you, {name}! Could you tell me a bit more about your current workflow?"
  ];

  async generateReply(context: ReplyContext): Promise<string> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));

    const template = this.templates[Math.floor(Math.random() * this.templates.length)];
    return template.replace('{name}', context.lead.name);
  }
}

// Real implementation using LangChain (when API key available)
class LangChainAIService implements AIServiceInterface {
  async generateReply(context: ReplyContext): Promise<string> {
    // PRODUCTION: Full LangChain implementation
    // const model = new ChatOpenAI({ ... });
    // const chain = prompt.pipe(model).pipe(outputParser);
    // return chain.invoke({ ... });

    // For now, use mock
    const mock = new MockAIService();
    return mock.generateReply(context);
  }
}

export function createAIService(): AIServiceInterface {
  if (config.ai.mockMode || !config.ai.openaiApiKey) {
    console.log('[AI] Using mock AI service');
    return new MockAIService();
  }

  console.log('[AI] Using LangChain AI service');
  return new LangChainAIService();
}
