import { Routes, Route } from 'react-router-dom';
import { MainLayout } from './components/Layout';
import { DocumentPage } from './pages/DocumentPage';
import { ChatPage } from './pages/ChatPage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { ErrorBoundary, ToastContainer } from './components/UI';

function App() {
  return (
    <ErrorBoundary>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/documents/:id" element={<DocumentPage />} />
          <Route path="/chats/:id" element={<ChatPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
        </Routes>
      </MainLayout>
      <ToastContainer />
    </ErrorBoundary>
  );
}

function Home() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">欢迎使用 AI PRD Writer</h1>
        <p className="text-gray-600 mb-6">AI驱动的产品需求文档编写工具</p>
        <p className="text-sm text-gray-500">
          从左侧导航栏选择或创建一个项目开始
        </p>
      </div>
    </div>
  );
}

export default App;
