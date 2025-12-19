import Database, { Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { schema } from './schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../../data/app.db');

const db: DatabaseType = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(schema);

// Insert default prompt template if not exists
const defaultPromptExists = db.prepare(
  'SELECT id FROM prompt_templates WHERE id = ?'
).get('default-prd');

if (!defaultPromptExists) {
  db.prepare(`
    INSERT INTO prompt_templates (id, name, content, is_default)
    VALUES (?, ?, ?, 1)
  `).run(
    'default-prd',
    'PRD文档助手',
    '你是一个专业的产品经理，帮助用户编写高质量的PRD文档。请根据用户的需求，提供结构清晰、内容完整的产品需求文档内容。'
  );
}

// Initialize default AI config if not exists
const defaultConfigExists = db.prepare(
  'SELECT id FROM ai_config WHERE id = ?'
).get('default');

if (!defaultConfigExists) {
  db.prepare('INSERT INTO ai_config (id) VALUES (?)').run('default');
}

export default db;
