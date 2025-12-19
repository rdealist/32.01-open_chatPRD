import db from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export interface Chat {
  id: string;
  projectId: string;
  documentId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

interface ChatRow {
  id: string;
  project_id: string;
  document_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  chat_id: string;
  role: string;
  content: string;
  created_at: string;
}

function rowToChat(row: ChatRow): Chat {
  return {
    id: row.id,
    projectId: row.project_id,
    documentId: row.document_id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    chatId: row.chat_id,
    role: row.role as 'user' | 'assistant' | 'system',
    content: row.content,
    createdAt: row.created_at,
  };
}


// Chat CRUD operations

export function createChat(projectId: string, title: string, documentId: string | null = null): Chat {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  db.prepare(`
    INSERT INTO chats (id, project_id, document_id, title, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, projectId, documentId, title, now, now);
  
  return {
    id,
    projectId,
    documentId,
    title,
    createdAt: now,
    updatedAt: now,
  };
}

export function getChats(): Chat[] {
  const rows = db.prepare('SELECT * FROM chats ORDER BY created_at DESC').all() as ChatRow[];
  return rows.map(rowToChat);
}

export function getChatsByProject(projectId: string): Chat[] {
  const rows = db.prepare(
    'SELECT * FROM chats WHERE project_id = ? ORDER BY created_at DESC'
  ).all(projectId) as ChatRow[];
  return rows.map(rowToChat);
}

export function getChatById(id: string): Chat | null {
  const row = db.prepare('SELECT * FROM chats WHERE id = ?').get(id) as ChatRow | undefined;
  return row ? rowToChat(row) : null;
}

export function updateChat(id: string, title: string, documentId?: string | null): Chat | null {
  const now = new Date().toISOString();
  const existing = getChatById(id);
  
  if (!existing) {
    return null;
  }
  
  const newDocumentId = documentId !== undefined ? documentId : existing.documentId;
  
  db.prepare(`
    UPDATE chats SET title = ?, document_id = ?, updated_at = ?
    WHERE id = ?
  `).run(title, newDocumentId, now, id);
  
  return getChatById(id);
}

export function deleteChat(id: string): boolean {
  // Foreign keys with ON DELETE CASCADE will handle related messages
  const result = db.prepare('DELETE FROM chats WHERE id = ?').run(id);
  return result.changes > 0;
}

export function chatExists(id: string): boolean {
  const row = db.prepare('SELECT 1 FROM chats WHERE id = ?').get(id);
  return !!row;
}


// Message CRUD operations

export function addMessage(chatId: string, role: 'user' | 'assistant' | 'system', content: string): Message {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  db.prepare(`
    INSERT INTO messages (id, chat_id, role, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, chatId, role, content, now);
  
  // Update chat's updated_at timestamp
  db.prepare('UPDATE chats SET updated_at = ? WHERE id = ?').run(now, chatId);
  
  return {
    id,
    chatId,
    role,
    content,
    createdAt: now,
  };
}

export function getMessagesByChat(chatId: string): Message[] {
  const rows = db.prepare(
    'SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC'
  ).all(chatId) as MessageRow[];
  return rows.map(rowToMessage);
}

export function getMessageById(id: string): Message | null {
  const row = db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as MessageRow | undefined;
  return row ? rowToMessage(row) : null;
}

export function deleteMessage(id: string): boolean {
  const result = db.prepare('DELETE FROM messages WHERE id = ?').run(id);
  return result.changes > 0;
}

export function getMessageCount(chatId: string): number {
  const result = db.prepare('SELECT COUNT(*) as count FROM messages WHERE chat_id = ?').get(chatId) as { count: number };
  return result.count;
}
