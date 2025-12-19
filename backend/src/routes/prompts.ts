import { Router, Request, Response, NextFunction } from 'express';
import * as promptService from '../services/promptService.js';

const router = Router();

// Error wrapper for async handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// GET /api/prompts - Get all prompt templates
router.get('/', asyncHandler(async (_req: Request, res: Response) => {
  const prompts = promptService.getPrompts();
  res.json({ success: true, data: prompts });
}));

// GET /api/prompts/default - Get default prompt template
router.get('/default', asyncHandler(async (_req: Request, res: Response) => {
  const prompt = promptService.getDefaultPrompt();
  
  if (!prompt) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '默认模板不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: prompt });
}));

// GET /api/prompts/:id - Get prompt template by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const prompt = promptService.getPromptById(id);
  
  if (!prompt) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '提示词模板不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: prompt });
}));

// POST /api/prompts - Create a new prompt template
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { name, content } = req.body;
  
  if (!name || typeof name !== 'string' || name.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '模板名称不能为空' }
    });
    return;
  }
  
  if (!content || typeof content !== 'string' || content.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '模板内容不能为空' }
    });
    return;
  }
  
  const prompt = promptService.createPrompt(name.trim(), content.trim(), false);
  res.status(201).json({ success: true, data: prompt });
}));

// PUT /api/prompts/:id - Update a prompt template
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, content } = req.body;
  
  if (!name || typeof name !== 'string' || name.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '模板名称不能为空' }
    });
    return;
  }
  
  if (!content || typeof content !== 'string' || content.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '模板内容不能为空' }
    });
    return;
  }
  
  const prompt = promptService.updatePrompt(id, name.trim(), content.trim());
  
  if (!prompt) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '提示词模板不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: prompt });
}));

// DELETE /api/prompts/:id - Delete a prompt template
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Check if it's a default prompt
  const prompt = promptService.getPromptById(id);
  if (prompt?.isDefault) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '不能删除默认模板' }
    });
    return;
  }
  
  const deleted = promptService.deletePrompt(id);
  
  if (!deleted) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '提示词模板不存在' }
    });
    return;
  }
  
  res.json({ success: true, message: '模板已删除' });
}));

export default router;
