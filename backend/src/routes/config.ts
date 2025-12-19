import { Router, Request, Response, NextFunction } from 'express';
import * as configService from '../services/configService.js';

const router = Router();

// Error wrapper for async handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// GET /api/config - Get current AI configuration
router.get('/', asyncHandler(async (_req: Request, res: Response) => {
  const config = configService.getConfig();
  
  // Mask API key for security (show only last 4 characters)
  const maskedConfig = {
    ...config,
    apiKey: config.apiKey ? `****${config.apiKey.slice(-4)}` : '',
  };
  
  res.json({ success: true, data: maskedConfig });
}));

// GET /api/config/models - Get supported models for a provider
router.get('/models', asyncHandler(async (req: Request, res: Response) => {
  const { provider, apiKey, baseUrl } = req.query;
  
  if (!provider || (provider !== 'openai' && provider !== 'gemini')) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '无效的提供商，必须是 openai 或 gemini' }
    });
    return;
  }
  
  // If API key is provided, fetch models from API
  if (apiKey && typeof apiKey === 'string') {
    try {
      const models = await configService.fetchModelsFromAPI(
        provider as 'openai' | 'gemini',
        apiKey,
        baseUrl as string | undefined
      );
      res.json({ success: true, data: models });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: { code: 'API_ERROR', message: (error as Error).message }
      });
    }
    return;
  }
  
  // Otherwise return predefined list
  const models = configService.getSupportedModels(provider as 'openai' | 'gemini');
  res.json({ success: true, data: models.map(m => ({ id: m, name: m })) });
}));

// PUT /api/config - Update AI configuration
router.put('/', asyncHandler(async (req: Request, res: Response) => {
  const { provider, apiKey, model, baseUrl } = req.body;
  
  // Validate required fields
  if (!provider || (provider !== 'openai' && provider !== 'gemini')) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '无效的提供商，必须是 openai 或 gemini' }
    });
    return;
  }
  
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'API密钥不能为空' }
    });
    return;
  }
  
  if (!model || typeof model !== 'string' || model.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '模型不能为空' }
    });
    return;
  }
  
  // Validate configuration
  const validation = configService.validateConfig(
    provider,
    apiKey.trim(),
    model.trim(),
    baseUrl || null
  );
  
  if (!validation.valid) {
    res.status(400).json({
      success: false,
      error: { 
        code: 'VALIDATION_ERROR', 
        message: validation.errors.join('; '),
        details: { errors: validation.errors }
      }
    });
    return;
  }
  
  // Update configuration
  const config = configService.updateConfig(
    provider,
    apiKey.trim(),
    model.trim(),
    baseUrl || null
  );
  
  // Mask API key in response
  const maskedConfig = {
    ...config,
    apiKey: `****${config.apiKey.slice(-4)}`,
  };
  
  res.json({ success: true, data: maskedConfig });
}));

// POST /api/config/validate - Validate API configuration without saving
router.post('/validate', asyncHandler(async (req: Request, res: Response) => {
  const { provider, apiKey, model, baseUrl } = req.body;
  
  // Validate required fields
  if (!provider || (provider !== 'openai' && provider !== 'gemini')) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '无效的提供商，必须是 openai 或 gemini' }
    });
    return;
  }
  
  if (!apiKey || typeof apiKey !== 'string') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'API密钥不能为空' }
    });
    return;
  }
  
  if (!model || typeof model !== 'string') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '模型不能为空' }
    });
    return;
  }
  
  // First do local validation
  const localValidation = configService.validateConfig(
    provider,
    apiKey,
    model,
    baseUrl || null
  );
  
  if (!localValidation.valid) {
    res.json({ 
      success: true, 
      data: localValidation 
    });
    return;
  }
  
  // Then do real API validation
  const apiValidation = await configService.testAPIConnection(
    provider,
    apiKey,
    model,
    baseUrl || null
  );
  
  res.json({ 
    success: true, 
    data: {
      valid: apiValidation.valid,
      errors: apiValidation.valid ? [] : [apiValidation.message],
      message: apiValidation.message
    }
  });
}));

export default router;
