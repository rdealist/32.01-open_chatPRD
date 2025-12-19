# Design Document

## Overview

AI PRD Writer 是一个前后端分离的Web应用，采用现代化技术栈构建。前端使用React + TypeScript + Tailwind CSS，后端使用Node.js + Express + TypeScript。数据存储采用SQLite实现轻量级本地持久化，支持OpenAI和Gemini两种AI模型的流式对话。提供Docker一键部署方案。

### 技术栈选择

**前端:**
- React 18 + TypeScript - 组件化开发，类型安全
- Vite - 快速构建工具
- Tailwind CSS - 原子化CSS框架
- Zustand - 轻量级状态管理
- React Router - 路由管理
- React Query - 服务端状态管理

**后端:**
- Node.js + Express + TypeScript - 轻量级API服务
- SQLite + better-sqlite3 - 轻量级嵌入式关系型数据库（单文件存储，无需外部服务）
- OpenAI SDK - OpenAI API集成
- Google Generative AI SDK - Gemini API集成

**部署:**
- Docker + Docker Compose - 容器化部署
- Nginx - 前端静态资源服务和API反向代理

## Architecture

```mermaid
graph TB
    subgraph Frontend["前端 (React SPA)"]
        UI[UI Components]
        Store[Zustand Store]
        API[API Client]
    end
    
    subgraph Backend["后端 (Express)"]
        Router[Express Router]
        Service[Business Services]
        AI[AI Service]
        DB[SQLite DAO]
    end
    
    subgraph External["外部服务"]
        OpenAI[OpenAI API]
        Gemini[Gemini API]
    end
    
    subgraph Storage["存储"]
        SQLite[(SQLite DB)]
    end
    
    UI --> Store
    Store --> API
    API -->|HTTP/SSE| Router
    Router --> Service
    Service --> AI
    Service --> DB
    AI --> OpenAI
    AI --> Gemini
    DB --> SQLite
```

### 目录结构

```
ai-prd-writer/
├── frontend/
│   ├── src/
│   │   ├── components/      # UI组件
│   │   ├── pages/           # 页面组件
│   │   ├── stores/          # Zustand状态
│   │   ├── services/        # API调用
│   │   ├── types/           # TypeScript类型
│   │   └── utils/           # 工具函数
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── routes/          # API路由
│   │   ├── services/        # 业务逻辑
│   │   ├── db/              # SQLite数据库配置和DAO
│   │   └── utils/           # 工具函数
│   ├── data/                # SQLite数据库文件目录
│   └── package.json
├── docker/
│   ├── Dockerfile.frontend
│   ├── Dockerfile.backend
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

## Components and Interfaces

### 前端组件

```typescript
// 侧边栏导航组件
interface SidebarProps {
  projects: Project[];
  activeProjectId: string | null;
  onProjectSelect: (id: string) => void;
  onNewProject: () => void;
}

// 对话组件
interface ChatProps {
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (content: string) => void;
}

// 消息输入组件
interface MessageInputProps {
  writingMode: boolean;
  onToggleWritingMode: () => void;
  onSend: (content: string) => void;
  selectedPrompt: PromptTemplate | null;
  onSelectPrompt: (prompt: PromptTemplate) => void;
}

// 设置面板组件
interface SettingsPanelProps {
  config: AIConfig;
  onSave: (config: AIConfig) => void;
}
```

### 后端API接口

```typescript
// 项目API
POST   /api/projects           // 创建项目
GET    /api/projects           // 获取项目列表
GET    /api/projects/:id       // 获取项目详情
PUT    /api/projects/:id       // 更新项目
DELETE /api/projects/:id       // 删除项目

// 文档API
POST   /api/documents          // 创建文档
GET    /api/documents          // 获取文档列表
GET    /api/documents/:id      // 获取文档详情
PUT    /api/documents/:id      // 更新文档
DELETE /api/documents/:id      // 删除文档

// 对话API
POST   /api/chats              // 创建对话
GET    /api/chats              // 获取对话列表
GET    /api/chats/:id          // 获取对话详情
POST   /api/chats/:id/messages // 发送消息(SSE流式响应)
DELETE /api/chats/:id          // 删除对话

// 提示词模板API
POST   /api/prompts            // 创建模板
GET    /api/prompts            // 获取模板列表
PUT    /api/prompts/:id        // 更新模板
DELETE /api/prompts/:id        // 删除模板

// 配置API
GET    /api/config             // 获取配置
PUT    /api/config             // 更新配置
POST   /api/config/validate    // 验证API配置

// 数据导入导出API
GET    /api/export             // 导出所有数据
POST   /api/import             // 导入数据
```

## Data Models

```typescript
// 项目
interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

// 文档
interface Document {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

// 对话
interface Chat {
  id: string;
  projectId: string;
  documentId: string | null;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

// 消息
interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: Date;
}

// 提示词模板
interface PromptTemplate {
  id: string;
  name: string;
  content: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// AI配置
interface AIConfig {
  id: string;
  provider: 'openai' | 'gemini';
  apiKey: string;
  model: string;
  baseUrl: string | null;  // OpenAI自定义端点
  updatedAt: Date;
}
```

### SQLite数据库Schema

使用SQLite + better-sqlite3存储数据，单文件存储在`backend/data/app.db`。

```sql
-- 项目表
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 文档表
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 对话表
CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  document_id TEXT,
  title TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
);

-- 消息表
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

-- 提示词模板表
CREATE TABLE IF NOT EXISTS prompt_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- AI配置表
CREATE TABLE IF NOT EXISTS ai_config (
  id TEXT PRIMARY KEY DEFAULT 'default',
  provider TEXT DEFAULT 'openai',
  api_key TEXT DEFAULT '',
  model TEXT DEFAULT 'gpt-3.5-turbo',
  base_url TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_documents_project ON documents(project_id);
CREATE INDEX IF NOT EXISTS idx_chats_project ON chats(project_id);
CREATE INDEX IF NOT EXISTS idx_chats_document ON chats(document_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id);
```

```typescript
// SQLite初始化
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';

const db = new Database('data/app.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 初始化表结构
db.exec(schema);

// 插入默认提示词模板
const defaultPrompt = db.prepare(`
  INSERT OR IGNORE INTO prompt_templates (id, name, content, is_default)
  VALUES (?, ?, ?, 1)
`);
defaultPrompt.run(
  'default-prd',
  'PRD文档助手',
  '你是一个专业的产品经理，帮助用户编写高质量的PRD文档...'
);

// 初始化默认配置
const defaultConfig = db.prepare(`
  INSERT OR IGNORE INTO ai_config (id) VALUES ('default')
`);
defaultConfig.run();
```

## Docker部署方案

### docker-compose.yml

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: .
      dockerfile: docker/Dockerfile.frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - app-network

  backend:
    build:
      context: .
      dockerfile: docker/Dockerfile.backend
    ports:
      - "3001:3001"
    volumes:
      - ./data:/app/data  # 持久化数据
    environment:
      - NODE_ENV=production
      - PORT=3001
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
```

### Dockerfile.frontend

```dockerfile
# 构建阶段
FROM node:20-alpine AS builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 运行阶段
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Dockerfile.backend

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --only=production
COPY backend/ ./
RUN npm run build
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

### nginx.conf

```nginx
server {
    listen 80;
    server_name localhost;
    
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    location /api {
        proxy_pass http://backend:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        
        # SSE支持
        proxy_set_header Cache-Control 'no-cache';
        proxy_buffering off;
        proxy_read_timeout 86400s;
    }
}
```

### 部署命令

```bash
# 一键启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重新构建
docker-compose up -d --build
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: 项目CRUD一致性

*For any* 有效的项目数据，创建项目后查询应返回相同数据；更新项目后查询应返回更新后的数据；删除项目后查询应返回空结果且关联的文档和对话也被删除。

**Validates: Requirements 1.2, 1.4, 1.5**

### Property 2: 文档CRUD一致性

*For any* 有效的文档数据和关联项目，创建文档后查询应返回相同数据且正确关联项目；更新文档后查询应返回更新后的内容；删除文档后查询应返回空结果。

**Validates: Requirements 3.1, 3.2, 3.4**

### Property 3: 文档项目过滤正确性

*For any* 项目ID，查询该项目的文档列表应只返回属于该项目的文档，不包含其他项目的文档。

**Validates: Requirements 3.3**

### Property 4: 提示词模板CRUD一致性

*For any* 有效的提示词模板数据，创建模板后查询应返回相同数据；更新模板后查询应返回更新后的内容；删除模板后查询应返回空结果。

**Validates: Requirements 5.1, 5.3, 5.4**

### Property 5: 对话上下文完整性

*For any* 对话会话，添加消息后查询对话历史应包含所有已添加的消息，且消息顺序与添加顺序一致。

**Validates: Requirements 2.4, 2.5**

### Property 6: 写作模式文档同步

*For any* 开启写作模式的对话，AI响应内容应被追加到关联文档的内容中。

**Validates: Requirements 2.3**

### Property 7: 数据导入导出往返一致性

*For any* 系统中的项目、文档和配置数据，导出后再导入应产生与原始数据等价的结果。

**Validates: Requirements 7.4, 7.5**

### Property 8: API配置持久化一致性

*For any* 有效的API配置，保存后查询应返回相同的配置数据（API密钥除外，可能被加密存储）。

**Validates: Requirements 4.4**

### Property 9: 无效配置错误处理

*For any* 无效的API配置（空API密钥、无效端点等），验证操作应返回明确的错误信息。

**Validates: Requirements 4.5**

### Property 10: 文档导出格式正确性

*For any* 文档，导出的Markdown内容应与文档原始内容一致。

**Validates: Requirements 3.5**

## Error Handling

### 前端错误处理

```typescript
// 全局错误边界
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // 记录错误并显示友好提示
  }
}

// API错误处理
interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}

// 错误类型
enum ErrorCode {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_KEY_INVALID = 'API_KEY_INVALID',
  MODEL_NOT_AVAILABLE = 'MODEL_NOT_AVAILABLE',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  STORAGE_ERROR = 'STORAGE_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
}
```

### 后端错误处理

```typescript
// 统一错误响应格式
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

// 错误中间件
const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof ValidationError) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: err.message } });
  }
  if (err instanceof AIServiceError) {
    return res.status(502).json({ success: false, error: { code: 'AI_SERVICE_ERROR', message: err.message } });
  }
  return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
};
```

### AI服务错误处理

- API密钥无效：提示用户检查配置
- 模型不可用：建议切换模型或稍后重试
- 速率限制：显示等待时间并自动重试
- 网络错误：提供重试选项

## Testing Strategy

### 测试框架选择

- **前端**: Vitest + React Testing Library
- **后端**: Vitest + Supertest
- **属性测试**: fast-check (JavaScript/TypeScript属性测试库)

### 单元测试

单元测试覆盖以下场景：

1. **数据模型验证**
   - 项目、文档、模板的创建验证
   - 必填字段检查
   - 数据类型验证

2. **业务逻辑**
   - 项目级联删除逻辑
   - 文档关联逻辑
   - 配置验证逻辑

3. **API端点**
   - 请求参数验证
   - 响应格式验证
   - 错误响应验证

### 属性测试

使用fast-check库实现属性测试，每个测试运行至少100次迭代。

**测试标注格式**: `**Feature: ai-prd-writer, Property {number}: {property_text}**`

1. **Property 1: 项目CRUD一致性**
   - 生成随机项目数据
   - 执行创建、读取、更新、删除操作
   - 验证每步操作后数据一致性

2. **Property 2: 文档CRUD一致性**
   - 生成随机文档数据和关联项目
   - 验证CRUD操作的数据一致性

3. **Property 3: 文档项目过滤正确性**
   - 生成多个项目和文档
   - 验证按项目过滤返回正确结果

4. **Property 4: 提示词模板CRUD一致性**
   - 生成随机模板数据
   - 验证CRUD操作的数据一致性

5. **Property 5: 对话上下文完整性**
   - 生成随机消息序列
   - 验证消息顺序和完整性

6. **Property 6: 写作模式文档同步**
   - 生成随机AI响应
   - 验证响应被正确写入文档

7. **Property 7: 数据导入导出往返一致性**
   - 生成随机系统数据
   - 导出后导入验证数据等价

8. **Property 8: API配置持久化一致性**
   - 生成随机有效配置
   - 验证保存后读取一致

9. **Property 9: 无效配置错误处理**
   - 生成各种无效配置
   - 验证返回正确错误信息

10. **Property 10: 文档导出格式正确性**
    - 生成随机文档内容
    - 验证导出Markdown一致

### 集成测试

1. **API集成测试**
   - 完整的CRUD流程测试
   - 跨实体关联测试

2. **AI服务集成测试**
   - OpenAI API调用测试（使用mock）
   - Gemini API调用测试（使用mock）
   - 流式响应处理测试
