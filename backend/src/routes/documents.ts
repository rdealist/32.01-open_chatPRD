import { Router, Request, Response, NextFunction } from 'express';
import * as documentService from '../services/documentService.js';
import * as projectService from '../services/projectService.js';

const router = Router();

// Error wrapper for async handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// GET /api/documents - Get all documents (optionally filtered by projectId)
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const { projectId } = req.query;
  
  let documents;
  if (projectId && typeof projectId === 'string') {
    documents = documentService.getDocumentsByProject(projectId);
  } else {
    documents = documentService.getDocuments();
  }
  
  res.json({ success: true, data: documents });
}));

// GET /api/documents/:id - Get document by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const document = documentService.getDocumentById(id);
  
  if (!document) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '文档不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: document });
}));

// GET /api/documents/:id/export - Export document as Markdown
router.get('/:id/export', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const document = documentService.getDocumentById(id);
  
  if (!document) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '文档不存在' }
    });
    return;
  }
  
  // Set headers for file download
  const filename = `${document.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')}.md`;
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  
  res.send(document.content);
}));

// POST /api/documents - Create a new document
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { projectId, title, content } = req.body;
  
  if (!projectId || typeof projectId !== 'string') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '项目ID不能为空' }
    });
    return;
  }
  
  if (!title || typeof title !== 'string' || title.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '文档标题不能为空' }
    });
    return;
  }
  
  // Check if project exists
  if (!projectService.projectExists(projectId)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '关联的项目不存在' }
    });
    return;
  }
  
  const document = documentService.createDocument(projectId, title.trim(), content || '');
  res.status(201).json({ success: true, data: document });
}));

// PUT /api/documents/:id - Update a document
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, content } = req.body;
  
  if (!title || typeof title !== 'string' || title.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '文档标题不能为空' }
    });
    return;
  }
  
  const document = documentService.updateDocument(id, title.trim(), content || '');
  
  if (!document) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '文档不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: document });
}));

// DELETE /api/documents/:id - Delete a document
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const deleted = documentService.deleteDocument(id);
  
  if (!deleted) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '文档不存在' }
    });
    return;
  }
  
  res.json({ success: true, message: '文档已删除' });
}));

export default router;
