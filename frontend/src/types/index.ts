// ============================================
// Core Entity Types
// ============================================

// 项目
export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

// 文档
export interface Document {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// 对话
export interface Chat {
  id: string;
  projectId: string;
  documentId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
}

// 消息
export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

// 提示词模板
export interface PromptTemplate {
  id: string;
  name: string;
  content: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// AI配置
export interface AIConfig {
  id: string;
  provider: 'openai' | 'gemini';
  apiKey: string;
  model: string;
  baseUrl: string | null;
  updatedAt: string;
}


// ============================================
// API Request Types
// ============================================

// 项目请求
export interface CreateProjectRequest {
  name: string;
  description?: string;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
}

// 文档请求
export interface CreateDocumentRequest {
  projectId: string;
  title: string;
  content?: string;
}

export interface UpdateDocumentRequest {
  title?: string;
  content?: string;
}

// 对话请求
export interface CreateChatRequest {
  projectId: string;
  documentId?: string | null;
  title: string;
}

// 消息请求
export interface SendMessageRequest {
  content: string;
  promptTemplateId?: string;
  writingMode?: boolean;
}

// 提示词模板请求
export interface CreatePromptTemplateRequest {
  name: string;
  content: string;
}

export interface UpdatePromptTemplateRequest {
  name?: string;
  content?: string;
}

// AI配置请求
export interface UpdateAIConfigRequest {
  provider?: 'openai' | 'gemini';
  apiKey?: string;
  model?: string;
  baseUrl?: string | null;
}

// ============================================
// API Response Types
// ============================================

// 通用API响应
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

// API错误
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// 错误代码枚举
export enum ErrorCode {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_KEY_INVALID = 'API_KEY_INVALID',
  MODEL_NOT_AVAILABLE = 'MODEL_NOT_AVAILABLE',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  STORAGE_ERROR = 'STORAGE_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  NOT_FOUND = 'NOT_FOUND',
}

// 配置验证响应
export interface ValidateConfigResponse {
  valid: boolean;
  message?: string;
  errors?: string[];
}

// 模型信息
export interface ModelInfo {
  id: string;
  name: string;
}

// 数据导出响应
export interface ExportDataResponse {
  projects: Project[];
  documents: Document[];
  chats: Chat[];
  messages: Message[];
  promptTemplates: PromptTemplate[];
  config: AIConfig;
  exportedAt: string;
}

// 数据导入请求
export interface ImportDataRequest {
  projects?: Project[];
  documents?: Document[];
  chats?: Chat[];
  messages?: Message[];
  promptTemplates?: PromptTemplate[];
  config?: AIConfig;
}

// ============================================
// UI State Types
// ============================================

// 加载状态
export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

// 写作模式状态
export interface WritingModeState {
  enabled: boolean;
  targetDocumentId: string | null;
}

// SSE消息事件
export interface SSEMessageEvent {
  type: 'content' | 'done' | 'error';
  content?: string;
  error?: string;
}
