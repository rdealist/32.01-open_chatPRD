import { Router } from 'express';
import projectRoutes from './projects.js';
import documentRoutes from './documents.js';
import chatRoutes from './chats.js';
import promptRoutes from './prompts.js';
import configRoutes from './config.js';
import dataRoutes from './data.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
router.use('/projects', projectRoutes);
router.use('/documents', documentRoutes);
router.use('/chats', chatRoutes);
router.use('/prompts', promptRoutes);
router.use('/config', configRoutes);
router.use('/', dataRoutes);

export default router;
