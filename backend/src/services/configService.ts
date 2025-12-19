import db from '../db/index.js';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface AIConfig {
  id: string;
  provider: 'openai' | 'gemini';
  apiKey: string;
  model: string;
  baseUrl: string | null;
  updatedAt: string;
}

export interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ModelInfo {
  id: string;
  name: string;
}

interface ConfigRow {
  id: string;
  provider: string;
  api_key: string;
  model: string;
  base_url: string | null;
  updated_at: string;
}

function rowToConfig(row: ConfigRow): AIConfig {
  return {
    id: row.id,
    provider: row.provider as 'openai' | 'gemini',
    apiKey: row.api_key,
    model: row.model,
    baseUrl: row.base_url,
    updatedAt: row.updated_at,
  };
}

export function getConfig(): AIConfig {
  const row = db.prepare('SELECT * FROM ai_config WHERE id = ?').get('default') as ConfigRow;
  return rowToConfig(row);
}

export function updateConfig(
  provider: 'openai' | 'gemini',
  apiKey: string,
  model: string,
  baseUrl: string | null = null
): AIConfig {
  const now = new Date().toISOString();
  
  db.prepare(`
    UPDATE ai_config 
    SET provider = ?, api_key = ?, model = ?, base_url = ?, updated_at = ?
    WHERE id = ?
  `).run(provider, apiKey, model, baseUrl, now, 'default');
  
  return getConfig();
}


// Validation functions

const OPENAI_MODELS = ['gpt-4', 'gpt-4-turbo', 'gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo'];
const GEMINI_MODELS = ['gemini-pro', 'gemini-1.5-pro', 'gemini-1.5-flash'];

export function validateConfig(
  provider: 'openai' | 'gemini',
  apiKey: string,
  model: string,
  baseUrl: string | null = null
): ConfigValidationResult {
  const errors: string[] = [];
  
  // Validate provider
  if (!['openai', 'gemini'].includes(provider)) {
    errors.push('无效的AI提供商，必须是 openai 或 gemini');
  }
  
  // Validate API key
  if (!apiKey || apiKey.trim() === '') {
    errors.push('API密钥不能为空');
  }
  
  // Validate model based on provider
  if (provider === 'openai') {
    if (!OPENAI_MODELS.includes(model) && !model.startsWith('gpt-')) {
      errors.push(`无效的OpenAI模型: ${model}`);
    }
  } else if (provider === 'gemini') {
    if (!GEMINI_MODELS.includes(model) && !model.startsWith('gemini-')) {
      errors.push(`无效的Gemini模型: ${model}`);
    }
  }
  
  // Validate baseUrl if provided (only for OpenAI)
  if (baseUrl && provider === 'openai') {
    try {
      new URL(baseUrl);
    } catch {
      errors.push('无效的自定义端点URL格式');
    }
  }
  
  // baseUrl is not supported for Gemini
  if (baseUrl && provider === 'gemini') {
    errors.push('Gemini不支持自定义端点');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getSupportedModels(provider: 'openai' | 'gemini'): string[] {
  return provider === 'openai' ? OPENAI_MODELS : GEMINI_MODELS;
}

export async function fetchModelsFromAPI(
  provider: 'openai' | 'gemini',
  apiKey: string,
  baseUrl?: string | null
): Promise<ModelInfo[]> {
  if (provider === 'openai') {
    try {
      const client = new OpenAI({
        apiKey,
        baseURL: baseUrl || undefined,
      });
      const response = await client.models.list();
      const chatModels = response.data
        .filter(m => m.id.includes('gpt') || m.id.includes('o1') || m.id.includes('o3'))
        .sort((a, b) => a.id.localeCompare(b.id));
      return chatModels.map(m => ({ id: m.id, name: m.id }));
    } catch (error) {
      throw new Error(`获取模型列表失败: ${(error as Error).message}`);
    }
  } else {
    // Gemini doesn't have a models list API, return predefined list
    return GEMINI_MODELS.map(m => ({ id: m, name: m }));
  }
}

export async function testAPIConnection(
  provider: 'openai' | 'gemini',
  apiKey: string,
  model: string,
  baseUrl?: string | null
): Promise<{ valid: boolean; message: string }> {
  try {
    if (provider === 'openai') {
      const client = new OpenAI({
        apiKey,
        baseURL: baseUrl || undefined,
      });
      // Test by listing models - lightweight API call
      await client.models.list();
      return { valid: true, message: 'API连接验证成功' };
    } else {
      const genAI = new GoogleGenerativeAI(apiKey);
      const genModel = genAI.getGenerativeModel({ model });
      // Test with a minimal request
      await genModel.generateContent('Hi');
      return { valid: true, message: 'API连接验证成功' };
    }
  } catch (error) {
    const errMsg = (error as Error).message;
    if (errMsg.includes('401') || errMsg.includes('Unauthorized') || errMsg.includes('API_KEY_INVALID')) {
      return { valid: false, message: 'API密钥无效' };
    }
    if (errMsg.includes('404') || errMsg.includes('not found')) {
      return { valid: false, message: '模型不存在或无权访问' };
    }
    if (errMsg.includes('429') || errMsg.includes('rate limit')) {
      return { valid: false, message: 'API请求频率超限，请稍后重试' };
    }
    return { valid: false, message: `验证失败: ${errMsg}` };
  }
}
