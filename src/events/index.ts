import { Event, EventType, EntityType } from '../models/event.model';
import { Storage } from '../storage';
import { generateId } from '../utils/id-generator';

// PRODUCTION: Use dedicated event streaming service:
// - Google Analytics 4 for user behavior tracking
// - Sentry for error tracking and monitoring
// - Segment for customer data platform
// - Kafka/RabbitMQ for event-driven architecture

class EventLogger {
  private storage: Storage | null = null;

  setStorage(storage: Storage): void {
    this.storage = storage;
  }

  async emit(type: EventType, data: { entityId: string; payload?: Record<string, unknown> }): Promise<Event> {
    const event: Event = {
      id: generateId(),
      type,
      entityType: this.inferEntityType(type),
      entityId: data.entityId,
      payload: data.payload || {},
      timestamp: new Date()
    };

    // Persist event
    if (this.storage) {
      await this.storage.createEvent(event);
    }

    // Log to console (structured JSON for easy parsing)
    console.log(JSON.stringify({
      level: 'info',
      type: 'event',
      event: event.type,
      entityType: event.entityType,
      entityId: event.entityId,
      timestamp: event.timestamp.toISOString(),
      payload: event.payload
    }));

    return event;
  }

  private inferEntityType(type: EventType): EntityType {
    if (type.startsWith('lead.')) return 'lead';
    if (type.startsWith('message.') || type.startsWith('reply.') || type.startsWith('ai.')) return 'message';
    return 'job';
  }
}

export const eventEmitter = new EventLogger();
