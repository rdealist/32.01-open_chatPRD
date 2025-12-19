import { create } from 'zustand';
import { Chat, Message, CreateChatRequest, SendMessageRequest, SSEMessageEvent } from '../types';
import { chatApi } from '../services/api';

interface ChatState {
  chats: Chat[];
  activeChatId: string | null;
  messages: Message[];
  isLoading: boolean;
  isStreaming: boolean;
  streamingContent: string;
  error: string | null;
  abortController: AbortController | null;

  // Actions
  fetchChats: (projectId?: string) => Promise<void>;
  createChat: (data: CreateChatRequest) => Promise<Chat>;
  deleteChat: (id: string) => Promise<void>;
  setActiveChat: (id: string | null) => void;
  fetchMessages: (chatId: string) => Promise<void>;
  sendMessage: (
    chatId: string,
    data: SendMessageRequest,
    onContent?: (content: string) => void
  ) => Promise<void>;
  abortStreaming: () => void;
  clearError: () => void;
  clearChats: () => void;
}

export const useChatStore = create<ChatState>()((set, get) => ({
  chats: [],
  activeChatId: null,
  messages: [],
  isLoading: false,
  isStreaming: false,
  streamingContent: '',
  error: null,
  abortController: null,

  fetchChats: async (projectId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const chats = await chatApi.getAll(projectId);
      set({ chats, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createChat: async (data: CreateChatRequest) => {
    set({ isLoading: true, error: null });
    try {
      const chat = await chatApi.create(data);
      set((state) => ({
        chats: [...state.chats, chat],
        isLoading: false,
      }));
      return chat;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  deleteChat: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await chatApi.delete(id);
      set((state) => ({
        chats: state.chats.filter((c) => c.id !== id),
        activeChatId: state.activeChatId === id ? null : state.activeChatId,
        messages: state.activeChatId === id ? [] : state.messages,
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  setActiveChat: (id: string | null) => {
    set({ activeChatId: id, messages: [], streamingContent: '' });
    if (id) {
      get().fetchMessages(id);
    }
  },

  fetchMessages: async (chatId: string) => {
    set({ isLoading: true, error: null });
    try {
      const messages = await chatApi.getMessages(chatId);
      set({ messages, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  sendMessage: async (
    chatId: string,
    data: SendMessageRequest,
    onContent?: (content: string) => void
  ) => {
    // Add user message to local state immediately
    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      chatId,
      role: 'user',
      content: data.content,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, userMessage],
      isStreaming: true,
      streamingContent: '',
      error: null,
    }));

    let fullContent = '';

    const controller = chatApi.sendMessage(
      chatId,
      data,
      (event: SSEMessageEvent) => {
        if (event.type === 'content' && event.content) {
          fullContent += event.content;
          set({ streamingContent: fullContent });
          onContent?.(fullContent);
        } else if (event.type === 'done') {
          // Add assistant message to local state
          const assistantMessage: Message = {
            id: `temp-assistant-${Date.now()}`,
            chatId,
            role: 'assistant',
            content: fullContent,
            createdAt: new Date().toISOString(),
          };
          set((state) => ({
            messages: [...state.messages, assistantMessage],
            isStreaming: false,
            streamingContent: '',
            abortController: null,
          }));
        } else if (event.type === 'error') {
          set({
            error: event.error || 'Unknown error',
            isStreaming: false,
            abortController: null,
          });
        }
      },
      (error: Error) => {
        set({
          error: error.message,
          isStreaming: false,
          abortController: null,
        });
      }
    );

    set({ abortController: controller });
  },

  abortStreaming: () => {
    const { abortController } = get();
    if (abortController) {
      abortController.abort();
      set({ isStreaming: false, abortController: null });
    }
  },

  clearError: () => {
    set({ error: null });
  },

  clearChats: () => {
    set({ chats: [], activeChatId: null, messages: [], streamingContent: '' });
  },
}));
