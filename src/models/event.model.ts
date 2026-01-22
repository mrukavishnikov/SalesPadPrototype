export enum EventType {
  // Lead events
  LEAD_CREATED = 'lead.created',
  LEAD_STATUS_CHANGED = 'lead.status_changed',

  // Message events
  MESSAGE_QUEUED = 'message.queued',
  MESSAGE_SENT = 'message.sent',
  MESSAGE_DELIVERED = 'message.delivered',
  MESSAGE_FAILED = 'message.failed',

  // Reply events
  REPLY_RECEIVED = 'reply.received',

  // AI events
  AI_REPLY_GENERATED = 'ai.reply_generated',
  AI_REPLY_SENT = 'ai.reply_sent',

  // Job events
  JOB_STARTED = 'job.started',
  JOB_COMPLETED = 'job.completed',
  JOB_FAILED = 'job.failed',
  JOB_RETRYING = 'job.retrying'
}

export type EntityType = 'lead' | 'message' | 'job';

export interface Event {
  id: string;
  type: EventType;
  entityType: EntityType;
  entityId: string;
  payload: Record<string, unknown>;
  timestamp: Date;
}

export interface CreateEventDTO {
  type: EventType;
  entityType: EntityType;
  entityId: string;
  payload: Record<string, unknown>;
}
