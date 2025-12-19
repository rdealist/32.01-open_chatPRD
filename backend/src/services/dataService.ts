import db from '../db/index.js';
import { Project, getProjects, createProject, deleteProject } from './projectService.js';
import { Document, getDocuments, createDocument, deleteDocument } from './documentService.js';
import { PromptTemplate, getPrompts, createPrompt, deletePrompt } from './promptService.js';

export interface ExportData {
  version: string;
  exportedAt: string;
  projects: Project[];
  documents: Document[];
  prompts: PromptTemplate[];
}

export interface ImportResult {
  success: boolean;
  imported: {
    projects: number;
    documents: number;
    prompts: number;
  };
  errors: string[];
}

/**
 * Export all data from the database
 */
export function exportData(): ExportData {
  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    projects: getProjects(),
    documents: getDocuments(),
    prompts: getPrompts().filter(p => !p.isDefault), // Exclude default prompts
  };
}

/**
 * Import data into the database
 * This will merge imported data with existing data
 */
export function importData(data: ExportData): ImportResult {
  const result: ImportResult = {
    success: true,
    imported: {
      projects: 0,
      documents: 0,
      prompts: 0,
    },
    errors: [],
  };

  const transaction = db.transaction(() => {
    // Import projects
    for (const project of data.projects) {
      try {
        const now = new Date().toISOString();
        db.prepare(`
          INSERT OR REPLACE INTO projects (id, name, description, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(project.id, project.name, project.description, project.createdAt, now);
        result.imported.projects++;
      } catch (err) {
        result.errors.push(`Failed to import project ${project.id}: ${err}`);
      }
    }

    // Import documents (must be after projects due to foreign key)
    for (const doc of data.documents) {
      try {
        const now = new Date().toISOString();
        db.prepare(`
          INSERT OR REPLACE INTO documents (id, project_id, title, content, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(doc.id, doc.projectId, doc.title, doc.content, doc.createdAt, now);
        result.imported.documents++;
      } catch (err) {
        result.errors.push(`Failed to import document ${doc.id}: ${err}`);
      }
    }

    // Import prompts (exclude default prompts)
    for (const prompt of data.prompts) {
      if (prompt.isDefault) continue; // Skip default prompts
      try {
        const now = new Date().toISOString();
        db.prepare(`
          INSERT OR REPLACE INTO prompt_templates (id, name, content, is_default, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(prompt.id, prompt.name, prompt.content, 0, prompt.createdAt, now);
        result.imported.prompts++;
      } catch (err) {
        result.errors.push(`Failed to import prompt ${prompt.id}: ${err}`);
      }
    }
  });

  try {
    transaction();
  } catch (err) {
    result.success = false;
    result.errors.push(`Transaction failed: ${err}`);
  }

  return result;
}

/**
 * Clear all non-default data from the database
 * Used for testing purposes
 */
export function clearAllData(): void {
  db.exec('DELETE FROM messages');
  db.exec('DELETE FROM chats');
  db.exec('DELETE FROM documents');
  db.exec('DELETE FROM projects');
  db.exec('DELETE FROM prompt_templates WHERE is_default = 0');
}
