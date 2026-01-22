import { createApp } from './app';
import { MemoryStore } from './storage';
import { InMemoryQueue } from './queue';
import { eventEmitter } from './events';
import { config } from './config';

async function main() {
  console.log('='.repeat(50));
  console.log('SalesPad Lead Capture Prototype');
  console.log('='.repeat(50));

  // Initialize storage
  // PRODUCTION: Use PostgreSQL/MongoDB with Prisma/TypeORM
  const storage = new MemoryStore();
  console.log('[Storage] In-memory store initialized');

  // Set storage for event emitter
  eventEmitter.setStorage(storage);
  console.log('[Events] Event logging enabled');

  // Initialize queue
  const queue = new InMemoryQueue(storage);
  queue.start(config.queue.processingInterval);
  console.log('[Queue] Processor started');

  // Create and start app
  const app = createApp(storage, queue);

  app.listen(config.port, () => {
    console.log('='.repeat(50));
    console.log(`Server running on http://localhost:${config.port}`);
    console.log(`Environment: ${config.env}`);
    console.log(`AI Mode: ${config.ai.mockMode ? 'Mock' : 'OpenAI'}`);
    console.log('='.repeat(50));
    console.log('');
    console.log('Available endpoints:');
    console.log('  POST /lead        - Create a new lead');
    console.log('  GET  /lead/:id    - Get lead with messages, jobs, events');
    console.log('  POST /send        - Queue outbound message');
    console.log('  POST /reply       - Simulate prospect reply');
    console.log('  POST /ai/reply    - Generate and send AI reply');
    console.log('  GET  /health      - Health check');
    console.log('');
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\nShutting down...');
    queue.stop();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\nShutting down...');
    queue.stop();
    process.exit(0);
  });
}

main().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
