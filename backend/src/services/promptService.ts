import db from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export interface PromptTemplate {
  id: string;
  name: string;
  content: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface PromptRow {
  id: string;
  name: string;
  content: string;
  is_default: number;
  created_at: string;
  updated_at: string;
}

function rowToPrompt(row: PromptRow): PromptTemplate {
  return {
    id: row.id,
    name: row.name,
    content: row.content,
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createPrompt(name: string, content: string, isDefault: boolean = false): PromptTemplate {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  db.prepare(`
    INSERT INTO prompt_templates (id, name, content, is_default, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, name, content, isDefault ? 1 : 0, now, now);
  
  return {
    id,
    name,
    content,
    isDefault,
    createdAt: now,
    updatedAt: now,
  };
}

export function getPrompts(): PromptTemplate[] {
  const rows = db.prepare('SELECT * FROM prompt_templates ORDER BY created_at DESC').all() as PromptRow[];
  return rows.map(rowToPrompt);
}


export function getPromptById(id: string): PromptTemplate | null {
  const row = db.prepare('SELECT * FROM prompt_templates WHERE id = ?').get(id) as PromptRow | undefined;
  return row ? rowToPrompt(row) : null;
}

export function getDefaultPrompt(): PromptTemplate | null {
  const row = db.prepare('SELECT * FROM prompt_templates WHERE is_default = 1').get() as PromptRow | undefined;
  return row ? rowToPrompt(row) : null;
}

export function updatePrompt(id: string, name: string, content: string): PromptTemplate | null {
  const now = new Date().toISOString();
  
  const result = db.prepare(`
    UPDATE prompt_templates SET name = ?, content = ?, updated_at = ?
    WHERE id = ?
  `).run(name, content, now, id);
  
  if (result.changes === 0) {
    return null;
  }
  
  return getPromptById(id);
}

export function deletePrompt(id: string): boolean {
  // Don't allow deleting default prompts
  const prompt = getPromptById(id);
  if (prompt?.isDefault) {
    return false;
  }
  
  const result = db.prepare('DELETE FROM prompt_templates WHERE id = ?').run(id);
  return result.changes > 0;
}

export function promptExists(id: string): boolean {
  const row = db.prepare('SELECT 1 FROM prompt_templates WHERE id = ?').get(id);
  return !!row;
}
