import { MessageChannel } from './message.model';

export enum JobType {
  SEND_EMAIL = 'send_email',
  SEND_SMS = 'send_sms',
  AI_REPLY = 'ai_reply'
}

export enum JobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  RETRYING = 'retrying'
}

export interface JobPayload {
  leadId: string;
  messageId?: string;
  channel?: MessageChannel;
  [key: string]: unknown;
}

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  payload: JobPayload;
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  nextRetryAt?: Date;
  createdAt: Date;
  processedAt?: Date;
  completedAt?: Date;
}

export interface CreateJobDTO {
  type: JobType;
  payload: JobPayload;
  maxAttempts?: number;
}
