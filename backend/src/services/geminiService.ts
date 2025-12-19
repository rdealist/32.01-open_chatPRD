import { GoogleGenerativeAI, Content } from '@google/generative-ai';
import { AIConfig } from './configService.js';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullContent: string) => void;
  onError: (error: Error) => void;
}

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: string;

  constructor(config: AIConfig) {
    this.genAI = new GoogleGenerativeAI(config.apiKey);
    this.model = config.model;
  }

  private convertMessages(messages: ChatMessage[]): { history: Content[]; lastMessage: string; systemInstruction?: string } {
    // Extract system message if present
    const systemMessage = messages.find(m => m.role === 'system');
    const nonSystemMessages = messages.filter(m => m.role !== 'system');
    
    // Convert to Gemini format (user/model roles)
    const history: Content[] = [];
    
    for (let i = 0; i < nonSystemMessages.length - 1; i++) {
      const msg = nonSystemMessages[i];
      history.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      });
    }
    
    const lastMessage = nonSystemMessages[nonSystemMessages.length - 1]?.content || '';
    
    return {
      history,
      lastMessage,
      systemInstruction: systemMessage?.content,
    };
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const { history, lastMessage, systemInstruction } = this.convertMessages(messages);
    
    const model = this.genAI.getGenerativeModel({
      model: this.model,
      systemInstruction,
    });

    const chat = model.startChat({ history });
    const result = await chat.sendMessage(lastMessage);
    
    return result.response.text();
  }

  async chatStream(messages: ChatMessage[], callbacks: StreamCallbacks): Promise<void> {
    try {
      const { history, lastMessage, systemInstruction } = this.convertMessages(messages);
      
      const model = this.genAI.getGenerativeModel({
        model: this.model,
        systemInstruction,
      });
      
      const chat = model.startChat({ history });
      const result = await chat.sendMessageStream(lastMessage);
      
      let fullContent = '';
      
      for await (const chunk of result.stream) {
        const token = chunk.text();
        if (token) {
          fullContent += token;
          callbacks.onToken(token);
        }
      }
      
      callbacks.onComplete(fullContent);
    } catch (error) {
      callbacks.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  async *chatStreamGenerator(messages: ChatMessage[]): AsyncGenerator<string, void, unknown> {
    const { history, lastMessage, systemInstruction } = this.convertMessages(messages);
    
    const model = this.genAI.getGenerativeModel({
      model: this.model,
      systemInstruction,
    });
    
    const chat = model.startChat({ history });
    const result = await chat.sendMessageStream(lastMessage);
    
    for await (const chunk of result.stream) {
      const token = chunk.text();
      if (token) {
        yield token;
      }
    }
  }

  async validateConnection(): Promise<boolean> {
    try {
      const model = this.genAI.getGenerativeModel({ model: this.model });
      await model.generateContent('test');
      return true;
    } catch {
      return false;
    }
  }
}
