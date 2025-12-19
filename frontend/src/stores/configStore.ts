import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AIConfig,
  PromptTemplate,
  UpdateAIConfigRequest,
  CreatePromptTemplateRequest,
  UpdatePromptTemplateRequest,
  ValidateConfigResponse,
} from '../types';
import { configApi, promptApi } from '../services/api';

interface ConfigState {
  config: AIConfig | null;
  prompts: PromptTemplate[];
  selectedPromptId: string | null;
  isLoading: boolean;
  error: string | null;

  // Config Actions
  fetchConfig: () => Promise<void>;
  updateConfig: (data: UpdateAIConfigRequest) => Promise<AIConfig>;
  validateConfig: (data: UpdateAIConfigRequest) => Promise<ValidateConfigResponse>;

  // Prompt Actions
  fetchPrompts: () => Promise<void>;
  createPrompt: (data: CreatePromptTemplateRequest) => Promise<PromptTemplate>;
  updatePrompt: (id: string, data: UpdatePromptTemplateRequest) => Promise<PromptTemplate>;
  deletePrompt: (id: string) => Promise<void>;
  setSelectedPrompt: (id: string | null) => void;

  clearError: () => void;
}

export const useConfigStore = create<ConfigState>()(
  persist(
    (set) => ({
      config: null,
      prompts: [],
      selectedPromptId: null,
      isLoading: false,
      error: null,

      fetchConfig: async () => {
        set({ isLoading: true, error: null });
        try {
          const config = await configApi.get();
          set({ config, isLoading: false });
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      updateConfig: async (data: UpdateAIConfigRequest) => {
        set({ isLoading: true, error: null });
        try {
          const config = await configApi.update(data);
          set({ config, isLoading: false });
          return config;
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      validateConfig: async (data: UpdateAIConfigRequest) => {
        set({ isLoading: true, error: null });
        try {
          const result = await configApi.validate(data);
          set({ isLoading: false });
          return result;
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      fetchPrompts: async () => {
        set({ isLoading: true, error: null });
        try {
          const prompts = await promptApi.getAll();
          set({ prompts, isLoading: false });
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      createPrompt: async (data: CreatePromptTemplateRequest) => {
        set({ isLoading: true, error: null });
        try {
          const prompt = await promptApi.create(data);
          set((state) => ({
            prompts: [...state.prompts, prompt],
            isLoading: false,
          }));
          return prompt;
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updatePrompt: async (id: string, data: UpdatePromptTemplateRequest) => {
        set({ isLoading: true, error: null });
        try {
          const prompt = await promptApi.update(id, data);
          set((state) => ({
            prompts: state.prompts.map((p) => (p.id === id ? prompt : p)),
            isLoading: false,
          }));
          return prompt;
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      deletePrompt: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
          await promptApi.delete(id);
          set((state) => ({
            prompts: state.prompts.filter((p) => p.id !== id),
            selectedPromptId: state.selectedPromptId === id ? null : state.selectedPromptId,
            isLoading: false,
          }));
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      setSelectedPrompt: (id: string | null) => {
        set({ selectedPromptId: id });
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'config-storage',
      partialize: (state) => ({ selectedPromptId: state.selectedPromptId }),
    }
  )
);
