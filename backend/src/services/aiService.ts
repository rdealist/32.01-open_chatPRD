import { getConfig, AIConfig } from './configService.js';
import { OpenAIService, ChatMessage as OpenAIChatMessage, StreamCallbacks as OpenAIStreamCallbacks } from './openaiService.js';
import { GeminiService, ChatMessage as GeminiChatMessage, StreamCallbacks as GeminiStreamCallbacks } from './geminiService.js';

// Re-export common types
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullContent: string) => void;
  onError: (error: Error) => void;
}

// Unified AI service interface
export interface IAIService {
  chat(messages: ChatMessage[]): Promise<string>;
  chatStream(messages: ChatMessage[], callbacks: StreamCallbacks): Promise<void>;
  chatStreamGenerator(messages: ChatMessage[]): AsyncGenerator<string, void, unknown>;
  validateConnection(): Promise<boolean>;
}

// AI Service Factory
export class AIServiceFactory {
  private static instance: IAIService | null = null;
  private static currentConfig: AIConfig | null = null;

  static getService(config?: AIConfig): IAIService {
    const activeConfig = config || getConfig();
    
    // Check if we need to create a new instance
    if (
      !this.instance ||
      !this.currentConfig ||
      this.currentConfig.provider !== activeConfig.provider ||
      this.currentConfig.apiKey !== activeConfig.apiKey ||
      this.currentConfig.model !== activeConfig.model ||
      this.currentConfig.baseUrl !== activeConfig.baseUrl
    ) {
      this.instance = this.createService(activeConfig);
      this.currentConfig = activeConfig;
    }
    
    return this.instance;
  }


  private static createService(config: AIConfig): IAIService {
    switch (config.provider) {
      case 'openai':
        return new OpenAIService(config);
      case 'gemini':
        return new GeminiService(config);
      default:
        throw new Error(`Unsupported AI provider: ${config.provider}`);
    }
  }

  static clearCache(): void {
    this.instance = null;
    this.currentConfig = null;
  }
}

// Convenience function to get the current AI service
export function getAIService(config?: AIConfig): IAIService {
  return AIServiceFactory.getService(config);
}

// Helper function to create a fresh service instance (useful for testing)
export function createAIService(config: AIConfig): IAIService {
  switch (config.provider) {
    case 'openai':
      return new OpenAIService(config);
    case 'gemini':
      return new GeminiService(config);
    default:
      throw new Error(`Unsupported AI provider: ${config.provider}`);
  }
}
