import { Router, Request, Response, NextFunction } from 'express';
import * as projectService from '../services/projectService.js';

const router = Router();

// Error wrapper for async handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// GET /api/projects - Get all projects
router.get('/', asyncHandler(async (_req: Request, res: Response) => {
  const projects = projectService.getProjects();
  res.json({ success: true, data: projects });
}));

// GET /api/projects/:id - Get project by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const project = projectService.getProjectById(id);
  
  if (!project) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '项目不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: project });
}));

// POST /api/projects - Create a new project
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { name, description } = req.body;
  
  if (!name || typeof name !== 'string' || name.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '项目名称不能为空' }
    });
    return;
  }
  
  const project = projectService.createProject(name.trim(), description || '');
  res.status(201).json({ success: true, data: project });
}));

// PUT /api/projects/:id - Update a project
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description } = req.body;
  
  if (!name || typeof name !== 'string' || name.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '项目名称不能为空' }
    });
    return;
  }
  
  const project = projectService.updateProject(id, name.trim(), description || '');
  
  if (!project) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '项目不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: project });
}));

// DELETE /api/projects/:id - Delete a project
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const deleted = projectService.deleteProject(id);
  
  if (!deleted) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '项目不存在' }
    });
    return;
  }
  
  res.json({ success: true, message: '项目已删除' });
}));

export default router;
