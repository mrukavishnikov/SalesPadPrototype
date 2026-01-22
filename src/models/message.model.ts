export enum MessageDirection {
  OUTBOUND = 'outbound',
  INBOUND = 'inbound'
}

export enum MessageStatus {
  QUEUED = 'queued',
  PROCESSING = 'processing',
  SENT = 'sent',
  DELIVERED = 'delivered',
  FAILED = 'failed'
}

export enum MessageChannel {
  EMAIL = 'email',
  SMS = 'sms'
}

export interface Message {
  id: string;
  leadId: string;
  direction: MessageDirection;
  channel: MessageChannel;
  status: MessageStatus;
  content: {
    subject?: string;
    body: string;
  };
  metadata?: {
    aiGenerated?: boolean;
    jobId?: string;
    error?: string;
    retryCount?: number;
  };
  createdAt: Date;
  sentAt?: Date;
}

export interface CreateMessageDTO {
  leadId: string;
  direction: MessageDirection;
  channel: MessageChannel;
  content: {
    subject?: string;
    body: string;
  };
  metadata?: Record<string, unknown>;
}
