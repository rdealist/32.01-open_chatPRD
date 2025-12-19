import { create } from 'zustand';
import { Document, CreateDocumentRequest, UpdateDocumentRequest } from '../types';
import { documentApi } from '../services/api';

interface DocumentState {
  documents: Document[];
  activeDocumentId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchDocuments: (projectId?: string) => Promise<void>;
  createDocument: (data: CreateDocumentRequest) => Promise<Document>;
  updateDocument: (id: string, data: UpdateDocumentRequest) => Promise<Document>;
  deleteDocument: (id: string) => Promise<void>;
  setActiveDocument: (id: string | null) => void;
  exportMarkdown: (id: string) => Promise<string>;
  clearError: () => void;
  clearDocuments: () => void;
}

export const useDocumentStore = create<DocumentState>()((set) => ({
  documents: [],
  activeDocumentId: null,
  isLoading: false,
  error: null,

  fetchDocuments: async (projectId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const documents = await documentApi.getAll(projectId);
      set({ documents, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createDocument: async (data: CreateDocumentRequest) => {
    set({ isLoading: true, error: null });
    try {
      const document = await documentApi.create(data);
      set((state) => ({
        documents: [...state.documents, document],
        isLoading: false,
      }));
      return document;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  updateDocument: async (id: string, data: UpdateDocumentRequest) => {
    set({ isLoading: true, error: null });
    try {
      const document = await documentApi.update(id, data);
      set((state) => ({
        documents: state.documents.map((d) => (d.id === id ? document : d)),
        isLoading: false,
      }));
      return document;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  deleteDocument: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await documentApi.delete(id);
      set((state) => ({
        documents: state.documents.filter((d) => d.id !== id),
        activeDocumentId: state.activeDocumentId === id ? null : state.activeDocumentId,
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  setActiveDocument: (id: string | null) => {
    set({ activeDocumentId: id });
  },

  exportMarkdown: async (id: string) => {
    try {
      return await documentApi.exportMarkdown(id);
    } catch (error) {
      set({ error: (error as Error).message });
      throw error;
    }
  },

  clearError: () => {
    set({ error: null });
  },

  clearDocuments: () => {
    set({ documents: [], activeDocumentId: null });
  },
}));
