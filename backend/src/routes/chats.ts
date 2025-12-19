import { Router, Request, Response, NextFunction } from 'express';
import * as chatService from '../services/chatService.js';
import * as projectService from '../services/projectService.js';
import * as documentService from '../services/documentService.js';
import { getAIService, ChatMessage } from '../services/aiService.js';
import { getConfig } from '../services/configService.js';

const router = Router();

// Error wrapper for async handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// GET /api/chats - Get all chats (optionally filtered by projectId)
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const { projectId } = req.query;
  
  let chats;
  if (projectId && typeof projectId === 'string') {
    chats = chatService.getChatsByProject(projectId);
  } else {
    chats = chatService.getChats();
  }
  
  res.json({ success: true, data: chats });
}));

// GET /api/chats/:id - Get chat by ID with messages
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const chat = chatService.getChatById(id);
  
  if (!chat) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '对话不存在' }
    });
    return;
  }
  
  const messages = chatService.getMessagesByChat(id);
  res.json({ success: true, data: { ...chat, messages } });
}));

// POST /api/chats - Create a new chat
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { projectId, title, documentId } = req.body;
  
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
      error: { code: 'VALIDATION_ERROR', message: '对话标题不能为空' }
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
  
  // Check if document exists (if provided)
  if (documentId && !documentService.documentExists(documentId)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '关联的文档不存在' }
    });
    return;
  }
  
  const chat = chatService.createChat(projectId, title.trim(), documentId || null);
  res.status(201).json({ success: true, data: chat });
}));

// PUT /api/chats/:id - Update a chat
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, documentId } = req.body;
  
  if (!title || typeof title !== 'string' || title.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '对话标题不能为空' }
    });
    return;
  }
  
  // Check if document exists (if provided)
  if (documentId && !documentService.documentExists(documentId)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '关联的文档不存在' }
    });
    return;
  }
  
  const chat = chatService.updateChat(id, title.trim(), documentId);
  
  if (!chat) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '对话不存在' }
    });
    return;
  }
  
  res.json({ success: true, data: chat });
}));

// DELETE /api/chats/:id - Delete a chat
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const deleted = chatService.deleteChat(id);
  
  if (!deleted) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '对话不存在' }
    });
    return;
  }
  
  res.json({ success: true, message: '对话已删除' });
}));

// POST /api/chats/:id/messages - Send a message and get AI response (SSE streaming)
router.post('/:id/messages', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { content, systemPrompt, writingMode } = req.body;
  
  // Validate chat exists
  const chat = chatService.getChatById(id);
  if (!chat) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: '对话不存在' }
    });
    return;
  }
  
  if (!content || typeof content !== 'string' || content.trim() === '') {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '消息内容不能为空' }
    });
    return;
  }
  
  // Check API configuration
  const config = getConfig();
  if (!config.apiKey) {
    res.status(400).json({
      success: false,
      error: { code: 'CONFIG_ERROR', message: '请先配置API密钥' }
    });
    return;
  }
  
  // Save user message
  const userMessage = chatService.addMessage(id, 'user', content.trim());
  
  // Build message history for AI
  const existingMessages = chatService.getMessagesByChat(id);
  const aiMessages: ChatMessage[] = [];
  
  // Add system prompt if provided
  if (systemPrompt && typeof systemPrompt === 'string') {
    aiMessages.push({ role: 'system', content: systemPrompt });
  }
  
  // Add conversation history (excluding the just-added user message to avoid duplication)
  for (const msg of existingMessages) {
    if (msg.id !== userMessage.id) {
      aiMessages.push({ role: msg.role, content: msg.content });
    }
  }
  
  // Add current user message
  aiMessages.push({ role: 'user', content: content.trim() });
  
  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  
  // Send user message event
  res.write(`event: user_message\ndata: ${JSON.stringify(userMessage)}\n\n`);
  
  try {
    const aiService = getAIService();
    let fullContent = '';
    
    // Stream AI response
    await aiService.chatStream(aiMessages, {
      onToken: (token: string) => {
        fullContent += token;
        res.write(`event: token\ndata: ${JSON.stringify({ token })}\n\n`);
      },
      onComplete: async (content: string) => {
        // Save assistant message
        const assistantMessage = chatService.addMessage(id, 'assistant', content);
        
        // If writing mode is enabled and chat has associated document, update document
        if (writingMode && chat.documentId) {
          const doc = documentService.getDocumentById(chat.documentId);
          if (doc) {
            const newContent = doc.content ? `${doc.content}\n\n${content}` : content;
            documentService.updateDocument(chat.documentId, doc.title, newContent);
          }
        }
        
        res.write(`event: complete\ndata: ${JSON.stringify(assistantMessage)}\n\n`);
        res.end();
      },
      onError: (error: Error) => {
        res.write(`event: error\ndata: ${JSON.stringify({ message: error.message })}\n\n`);
        res.end();
      }
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'AI服务调用失败';
    res.write(`event: error\ndata: ${JSON.stringify({ message: errorMessage })}\n\n`);
    res.end();
  }
}));

export default router;
