import { Router, Request, Response, NextFunction } from 'express';
import * as dataService from '../services/dataService.js';

const router = Router();

// Error wrapper for async handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// GET /api/export - Export all data as JSON
router.get('/export', asyncHandler(async (_req: Request, res: Response) => {
  const data = dataService.exportData();
  
  // Set headers for file download
  const filename = `ai-prd-writer-export-${new Date().toISOString().split('T')[0]}.json`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  
  res.json(data);
}));

// POST /api/import - Import data from JSON
router.post('/import', asyncHandler(async (req: Request, res: Response) => {
  const data = req.body;
  
  // Validate import data structure
  if (!data || typeof data !== 'object') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '无效的导入数据格式' }
    });
    return;
  }
  
  if (!data.version || typeof data.version !== 'string') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '缺少版本信息' }
    });
    return;
  }
  
  if (!Array.isArray(data.projects)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '缺少项目数据' }
    });
    return;
  }
  
  if (!Array.isArray(data.documents)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '缺少文档数据' }
    });
    return;
  }
  
  if (!Array.isArray(data.prompts)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '缺少提示词模板数据' }
    });
    return;
  }
  
  // Perform import
  const result = dataService.importData(data);
  
  if (!result.success) {
    res.status(500).json({
      success: false,
      error: { 
        code: 'IMPORT_ERROR', 
        message: '导入过程中发生错误',
        details: { errors: result.errors }
      }
    });
    return;
  }
  
  res.json({ 
    success: true, 
    data: {
      imported: result.imported,
      errors: result.errors
    },
    message: `成功导入 ${result.imported.projects} 个项目, ${result.imported.documents} 个文档, ${result.imported.prompts} 个模板`
  });
}));

export default router;
