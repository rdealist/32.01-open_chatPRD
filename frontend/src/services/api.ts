import axios, { AxiosError, AxiosInstance } from 'axios';
import {
  Project,
  Document,
  Chat,
  Message,
  PromptTemplate,
  AIConfig,
  ApiResponse,
  CreateProjectRequest,
  UpdateProjectRequest,
  CreateDocumentRequest,
  UpdateDocumentRequest,
  CreateChatRequest,
  SendMessageRequest,
  CreatePromptTemplateRequest,
  UpdatePromptTemplateRequest,
  UpdateAIConfigRequest,
  ValidateConfigResponse,
  ExportDataResponse,
  ImportDataRequest,
  SSEMessageEvent,
  ModelInfo,
} from '../types';

// ============================================
// Axios Instance and Interceptors
// ============================================

const api: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    const errorMessage = error.response?.data?.error?.message || error.message;
    console.error('API Error:', errorMessage);
    return Promise.reject(error);
  }
);

// ============================================
// Project API
// ============================================

export const projectApi = {
  getAll: async (): Promise<Project[]> => {
    const response = await api.get<ApiResponse<Project[]>>('/projects');
    return response.data.data || [];
  },

  getById: async (id: string): Promise<Project | null> => {
    const response = await api.get<ApiResponse<Project>>(`/projects/${id}`);
    return response.data.data || null;
  },

  create: async (data: CreateProjectRequest): Promise<Project> => {
    const response = await api.post<ApiResponse<Project>>('/projects', data);
    return response.data.data!;
  },

  update: async (id: string, data: UpdateProjectRequest): Promise<Project> => {
    const response = await api.put<ApiResponse<Project>>(`/projects/${id}`, data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/projects/${id}`);
  },
};

// ============================================
// Document API
// ============================================

export const documentApi = {
  getAll: async (projectId?: string): Promise<Document[]> => {
    const params = projectId ? { projectId } : {};
    const response = await api.get<ApiResponse<Document[]>>('/documents', { params });
    return response.data.data || [];
  },

  getById: async (id: string): Promise<Document | null> => {
    const response = await api.get<ApiResponse<Document>>(`/documents/${id}`);
    return response.data.data || null;
  },

  create: async (data: CreateDocumentRequest): Promise<Document> => {
    const response = await api.post<ApiResponse<Document>>('/documents', data);
    return response.data.data!;
  },

  update: async (id: string, data: UpdateDocumentRequest): Promise<Document> => {
    const response = await api.put<ApiResponse<Document>>(`/documents/${id}`, data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/documents/${id}`);
  },

  exportMarkdown: async (id: string): Promise<string> => {
    const response = await api.get<string>(`/documents/${id}/export`, {
      responseType: 'text',
    });
    return response.data;
  },
};

// ============================================
// Chat API
// ============================================

export const chatApi = {
  getAll: async (projectId?: string): Promise<Chat[]> => {
    const params = projectId ? { projectId } : {};
    const response = await api.get<ApiResponse<Chat[]>>('/chats', { params });
    return response.data.data || [];
  },

  getById: async (id: string): Promise<Chat | null> => {
    const response = await api.get<ApiResponse<Chat>>(`/chats/${id}`);
    return response.data.data || null;
  },

  create: async (data: CreateChatRequest): Promise<Chat> => {
    const response = await api.post<ApiResponse<Chat>>('/chats', data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/chats/${id}`);
  },

  getMessages: async (chatId: string): Promise<Message[]> => {
    const response = await api.get<ApiResponse<Message[]>>(`/chats/${chatId}/messages`);
    return response.data.data || [];
  },

  // SSE流式消息发送
  sendMessage: (
    chatId: string,
    data: SendMessageRequest,
    onMessage: (event: SSEMessageEvent) => void,
    onError?: (error: Error) => void
  ): AbortController => {
    const controller = new AbortController();

    const fetchSSE = async () => {
      try {
        const response = await fetch(`/api/chats/${chatId}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify(data),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response body');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                onMessage({ type: 'done' });
              } else {
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.content) {
                    onMessage({ type: 'content', content: parsed.content });
                  }
                  if (parsed.error) {
                    onMessage({ type: 'error', error: parsed.error });
                  }
                } catch {
                  // Non-JSON data, treat as content
                  onMessage({ type: 'content', content: data });
                }
              }
            }
          }
        }
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          onError?.(error as Error);
          onMessage({ type: 'error', error: (error as Error).message });
        }
      }
    };

    fetchSSE();
    return controller;
  },
};

// ============================================
// Prompt Template API
// ============================================

export const promptApi = {
  getAll: async (): Promise<PromptTemplate[]> => {
    const response = await api.get<ApiResponse<PromptTemplate[]>>('/prompts');
    return response.data.data || [];
  },

  getById: async (id: string): Promise<PromptTemplate | null> => {
    const response = await api.get<ApiResponse<PromptTemplate>>(`/prompts/${id}`);
    return response.data.data || null;
  },

  create: async (data: CreatePromptTemplateRequest): Promise<PromptTemplate> => {
    const response = await api.post<ApiResponse<PromptTemplate>>('/prompts', data);
    return response.data.data!;
  },

  update: async (id: string, data: UpdatePromptTemplateRequest): Promise<PromptTemplate> => {
    const response = await api.put<ApiResponse<PromptTemplate>>(`/prompts/${id}`, data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/prompts/${id}`);
  },
};


// ============================================
// Config API
// ============================================

export const configApi = {
  get: async (): Promise<AIConfig> => {
    const response = await api.get<ApiResponse<AIConfig>>('/config');
    return response.data.data!;
  },

  update: async (data: UpdateAIConfigRequest): Promise<AIConfig> => {
    const response = await api.put<ApiResponse<AIConfig>>('/config', data);
    return response.data.data!;
  },

  validate: async (data: UpdateAIConfigRequest): Promise<ValidateConfigResponse> => {
    const response = await api.post<ApiResponse<ValidateConfigResponse>>('/config/validate', data);
    return response.data.data!;
  },

  getModels: async (provider: 'openai' | 'gemini', apiKey?: string, baseUrl?: string): Promise<ModelInfo[]> => {
    const params: Record<string, string> = { provider };
    if (apiKey) params.apiKey = apiKey;
    if (baseUrl) params.baseUrl = baseUrl;
    const response = await api.get<ApiResponse<ModelInfo[]>>('/config/models', { params });
    return response.data.data || [];
  },
};

// ============================================
// Data Import/Export API
// ============================================

export const dataApi = {
  export: async (): Promise<ExportDataResponse> => {
    const response = await api.get<ApiResponse<ExportDataResponse>>('/export');
    return response.data.data!;
  },

  import: async (data: ImportDataRequest): Promise<void> => {
    await api.post('/import', data);
  },
};

export default api;
