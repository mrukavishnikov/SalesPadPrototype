import { Router } from 'express';
import { LeadController } from '../controllers/lead.controller';
import { MessageController } from '../controllers/message.controller';
import { AIController } from '../controllers/ai.controller';
import { Storage } from '../../storage';
import { InMemoryQueue } from '../../queue';

export function createRoutes(storage: Storage, queue: InMemoryQueue): Router {
  const router = Router();

  // Initialize controllers
  const leadController = new LeadController(storage);
  const messageController = new MessageController(storage, queue);
  const aiController = new AIController(storage, queue);

  // Lead endpoints
  router.post('/lead', leadController.createLead);
  router.get('/lead/:id', leadController.getLeadWithDetails);

  // Message endpoints
  router.post('/send', messageController.sendMessage);
  router.post('/reply', messageController.receiveReply);

  // AI endpoints
  router.post('/ai/reply', aiController.generateAndQueueReply);

  return router;
}
