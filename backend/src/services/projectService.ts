import db from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface ProjectRow {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createProject(name: string, description: string = ''): Project {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  db.prepare(`
    INSERT INTO projects (id, name, description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, name, description, now, now);
  
  return {
    id,
    name,
    description,
    createdAt: now,
    updatedAt: now,
  };
}

export function getProjects(): Project[] {
  const rows = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all() as ProjectRow[];
  return rows.map(rowToProject);
}

export function getProjectById(id: string): Project | null {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined;
  return row ? rowToProject(row) : null;
}


export function updateProject(id: string, name: string, description: string): Project | null {
  const now = new Date().toISOString();
  
  const result = db.prepare(`
    UPDATE projects SET name = ?, description = ?, updated_at = ?
    WHERE id = ?
  `).run(name, description, now, id);
  
  if (result.changes === 0) {
    return null;
  }
  
  return getProjectById(id);
}

export function deleteProject(id: string): boolean {
  // Foreign keys with ON DELETE CASCADE will handle related documents and chats
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  return result.changes > 0;
}

export function projectExists(id: string): boolean {
  const row = db.prepare('SELECT 1 FROM projects WHERE id = ?').get(id);
  return !!row;
}
