import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Project, CreateProjectRequest, UpdateProjectRequest } from '../types';
import { projectApi } from '../services/api';

interface ProjectState {
  projects: Project[];
  activeProjectId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchProjects: () => Promise<void>;
  createProject: (data: CreateProjectRequest) => Promise<Project>;
  updateProject: (id: string, data: UpdateProjectRequest) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  setActiveProject: (id: string | null) => void;
  clearError: () => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      projects: [],
      activeProjectId: null,
      isLoading: false,
      error: null,

      fetchProjects: async () => {
        set({ isLoading: true, error: null });
        try {
          const projects = await projectApi.getAll();
          set({ projects, isLoading: false });
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      createProject: async (data: CreateProjectRequest) => {
        set({ isLoading: true, error: null });
        try {
          const project = await projectApi.create(data);
          set((state) => ({
            projects: [...state.projects, project],
            isLoading: false,
          }));
          return project;
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateProject: async (id: string, data: UpdateProjectRequest) => {
        set({ isLoading: true, error: null });
        try {
          const project = await projectApi.update(id, data);
          set((state) => ({
            projects: state.projects.map((p) => (p.id === id ? project : p)),
            isLoading: false,
          }));
          return project;
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      deleteProject: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
          await projectApi.delete(id);
          set((state) => ({
            projects: state.projects.filter((p) => p.id !== id),
            activeProjectId: state.activeProjectId === id ? null : state.activeProjectId,
            isLoading: false,
          }));
        } catch (error) {
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      setActiveProject: (id: string | null) => {
        set({ activeProjectId: id });
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'project-storage',
      partialize: (state) => ({ activeProjectId: state.activeProjectId }),
    }
  )
);
