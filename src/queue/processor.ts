import { Job, JobType } from '../models/job.model';
import { MessageStatus } from '../models/message.model';
import { LeadStatus } from '../models/lead.model';
import { Storage } from '../storage';
import { eventEmitter } from '../events';
import { EventType } from '../models/event.model';

export async function processJob(job: Job, storage: Storage): Promise<void> {
  await eventEmitter.emit(EventType.JOB_STARTED, {
    entityId: job.id,
    payload: { type: job.type, leadId: job.payload.leadId }
  });

  switch (job.type) {
    case JobType.SEND_EMAIL:
      await processSendEmailJob(job, storage);
      break;
    case JobType.SEND_SMS:
      await processSendSmsJob(job, storage);
      break;
    case JobType.AI_REPLY:
      await processAiReplyJob(job, storage);
      break;
    default:
      throw new Error(`Unknown job type: ${job.type}`);
  }
}

async function processSendEmailJob(job: Job, storage: Storage): Promise<void> {
  const { messageId, leadId } = job.payload;

  if (!messageId) {
    throw new Error('Message ID is required');
  }

  // Update message status to processing
  await storage.updateMessage(messageId, { status: MessageStatus.PROCESSING });

  // Simulate email sending (mock for prototype)
  // In production, this would call SendGrid/SES API
  await mockSendEmail(job);

  // Update message status to sent
  await storage.updateMessage(messageId, {
    status: MessageStatus.SENT,
    sentAt: new Date()
  });

  // Update lead status to contacted
  await storage.updateLead(leadId, { status: LeadStatus.CONTACTED });

  // Emit message sent event
  await eventEmitter.emit(EventType.MESSAGE_SENT, {
    entityId: messageId,
    payload: { leadId, jobId: job.id }
  });
}

async function processSendSmsJob(job: Job, storage: Storage): Promise<void> {
  const { messageId, leadId } = job.payload;

  if (!messageId) {
    throw new Error('Message ID is required');
  }

  await storage.updateMessage(messageId, { status: MessageStatus.PROCESSING });

  // Simulate SMS sending
  await mockSendSms(job);

  await storage.updateMessage(messageId, {
    status: MessageStatus.SENT,
    sentAt: new Date()
  });

  await storage.updateLead(leadId, { status: LeadStatus.CONTACTED });

  await eventEmitter.emit(EventType.MESSAGE_SENT, {
    entityId: messageId,
    payload: { leadId, jobId: job.id }
  });
}

async function processAiReplyJob(job: Job, storage: Storage): Promise<void> {
  const { messageId, leadId } = job.payload;

  if (!messageId) {
    throw new Error('Message ID is required');
  }

  await storage.updateMessage(messageId, { status: MessageStatus.PROCESSING });

  // Simulate sending AI-generated reply
  await mockSendEmail(job);

  await storage.updateMessage(messageId, {
    status: MessageStatus.SENT,
    sentAt: new Date()
  });

  await storage.updateLead(leadId, { status: LeadStatus.ENGAGED });

  await eventEmitter.emit(EventType.AI_REPLY_SENT, {
    entityId: messageId,
    payload: { leadId, jobId: job.id }
  });
}

// =============================================================================
// MOCK FUNCTIONS FOR PROTOTYPE
// =============================================================================
// PRODUCTION: Replace with real integrations:
// - Email: SendGrid, AWS SES, Mailgun - handle delivery webhooks
// - SMS: Twilio, MessageBird - handle inbound webhooks

async function mockSendEmail(job: Job): Promise<void> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

  // Simulate occasional failures for testing retry logic (10% chance)
  if (Math.random() < 0.1) {
    throw new Error('MOCK_NETWORK_ERROR: Simulated email sending failure');
  }

  console.log(`[Mock] Email sent for job ${job.id}`);
}

async function mockSendSms(job: Job): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 300));

  if (Math.random() < 0.1) {
    throw new Error('MOCK_NETWORK_ERROR: Simulated SMS sending failure');
  }

  console.log(`[Mock] SMS sent for job ${job.id}`);
}
