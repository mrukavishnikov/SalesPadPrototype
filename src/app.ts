import express, { Application } from 'express';
import { createRoutes } from './api/routes';
import { errorHandler } from './api/middleware/errorHandler';
import { Storage } from './storage';
import { InMemoryQueue } from './queue';

export function createApp(storage: Storage, queue: InMemoryQueue): Application {
  const app = express();

  // Middleware
  app.use(express.json());

  // Request logging
  app.use((req, res, next) => {
    console.log(JSON.stringify({
      level: 'info',
      type: 'request',
      method: req.method,
      path: req.path,
      timestamp: new Date().toISOString()
    }));
    next();
  });

  // API Routes
  app.use('/', createRoutes(storage, queue));

  // Health check
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  // Error handling (must be last)
  app.use(errorHandler);

  return app;
}
