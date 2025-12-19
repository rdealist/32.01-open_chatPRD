import db from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export interface Document {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface DocumentRow {
  id: string;
  project_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

function rowToDocument(row: DocumentRow): Document {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createDocument(projectId: string, title: string, content: string = ''): Document {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  db.prepare(`
    INSERT INTO documents (id, project_id, title, content, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, projectId, title, content, now, now);
  
  return {
    id,
    projectId,
    title,
    content,
    createdAt: now,
    updatedAt: now,
  };
}

export function getDocuments(): Document[] {
  const rows = db.prepare('SELECT * FROM documents ORDER BY created_at DESC').all() as DocumentRow[];
  return rows.map(rowToDocument);
}


export function getDocumentsByProject(projectId: string): Document[] {
  const rows = db.prepare(
    'SELECT * FROM documents WHERE project_id = ? ORDER BY created_at DESC'
  ).all(projectId) as DocumentRow[];
  return rows.map(rowToDocument);
}

export function getDocumentById(id: string): Document | null {
  const row = db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as DocumentRow | undefined;
  return row ? rowToDocument(row) : null;
}

export function updateDocument(id: string, title: string, content: string): Document | null {
  const now = new Date().toISOString();
  
  const result = db.prepare(`
    UPDATE documents SET title = ?, content = ?, updated_at = ?
    WHERE id = ?
  `).run(title, content, now, id);
  
  if (result.changes === 0) {
    return null;
  }
  
  return getDocumentById(id);
}

export function deleteDocument(id: string): boolean {
  // Foreign keys with ON DELETE CASCADE will handle related chats
  const result = db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  return result.changes > 0;
}

export function documentExists(id: string): boolean {
  const row = db.prepare('SELECT 1 FROM documents WHERE id = ?').get(id);
  return !!row;
}
