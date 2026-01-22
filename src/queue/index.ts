import { Job, JobStatus, JobType, CreateJobDTO } from '../models/job.model';
import { Storage } from '../storage';
import { generateId } from '../utils/id-generator';
import { eventEmitter } from '../events';
import { EventType } from '../models/event.model';
import { processJob } from './processor';

// PRODUCTION: Replace with distributed job queue:
// - BullMQ + Redis for reliable job processing
// - AWS SQS for serverless deployments
// - RabbitMQ for enterprise setups

export class InMemoryQueue {
  private storage: Storage;
  private processing = false;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  async addJob(dto: CreateJobDTO): Promise<Job> {
    const job: Job = {
      id: generateId(),
      type: dto.type,
      status: JobStatus.PENDING,
      payload: dto.payload,
      attempts: 0,
      maxAttempts: dto.maxAttempts || 3,
      createdAt: new Date()
    };

    await this.storage.createJob(job);

    console.log(`[Queue] Job added: ${job.id} (${job.type})`);

    return job;
  }

  start(intervalMs: number = 1000): void {
    if (this.intervalId) return;

    console.log('[Queue] Starting processor...');

    this.intervalId = setInterval(async () => {
      if (this.processing) return;

      this.processing = true;
      try {
        await this.processNextJob();
      } finally {
        this.processing = false;
      }
    }, intervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('[Queue] Processor stopped');
    }
  }

  private async processNextJob(): Promise<void> {
    const pendingJobs = await this.storage.getPendingJobs();

    if (pendingJobs.length === 0) return;

    const job = pendingJobs[0];

    console.log(`[Queue] Processing job: ${job.id} (${job.type})`);

    await this.storage.updateJob(job.id, {
      status: JobStatus.PROCESSING,
      processedAt: new Date(),
      attempts: job.attempts + 1
    });

    try {
      await processJob(job, this.storage);

      await this.storage.updateJob(job.id, {
        status: JobStatus.COMPLETED,
        completedAt: new Date()
      });

      await eventEmitter.emit(EventType.JOB_COMPLETED, {
        entityId: job.id,
        payload: { type: job.type, leadId: job.payload.leadId }
      });

      console.log(`[Queue] Job completed: ${job.id}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      if (job.attempts + 1 < job.maxAttempts) {
        // Schedule retry with exponential backoff
        const delay = 2000 * Math.pow(2, job.attempts);
        const nextRetryAt = new Date(Date.now() + delay);

        await this.storage.updateJob(job.id, {
          status: JobStatus.RETRYING,
          lastError: errorMessage,
          nextRetryAt
        });

        await eventEmitter.emit(EventType.JOB_RETRYING, {
          entityId: job.id,
          payload: {
            type: job.type,
            attempt: job.attempts + 1,
            nextRetryAt: nextRetryAt.toISOString(),
            error: errorMessage
          }
        });

        console.log(`[Queue] Job will retry: ${job.id} at ${nextRetryAt.toISOString()}`);
      } else {
        await this.storage.updateJob(job.id, {
          status: JobStatus.FAILED,
          lastError: errorMessage
        });

        await eventEmitter.emit(EventType.JOB_FAILED, {
          entityId: job.id,
          payload: {
            type: job.type,
            error: errorMessage,
            attempts: job.attempts + 1
          }
        });

        console.log(`[Queue] Job failed: ${job.id} - ${errorMessage}`);
      }
    }
  }
}

export { processJob } from './processor';
