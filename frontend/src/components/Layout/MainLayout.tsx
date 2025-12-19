import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { ProjectModal } from '../Modals/ProjectModal';
import { DocumentModal } from '../Modals/DocumentModal';
import { ChatModal } from '../Modals/ChatModal';
import { useProjectStore, toast } from '../../stores';
import { Project } from '../../types';

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  const { activeProjectId } = useProjectStore();

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleNewDocument = () => {
    if (!activeProjectId) {
      toast.warning('请先选择一个项目');
      return;
    }
    setShowDocumentModal(true);
  };

  const handleNewChat = () => {
    if (!activeProjectId) {
      toast.warning('请先选择一个项目');
      return;
    }
    setShowChatModal(true);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        isMobile={isMobile}
        onClose={() => setSidebarOpen(false)}
        onNewProject={() => {
          setEditingProject(null);
          setShowProjectModal(true);
        }}
        onNewDocument={handleNewDocument}
        onNewChat={handleNewChat}
        onEditProject={(project) => {
          setEditingProject(project);
          setShowProjectModal(true);
        }}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center">
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Toggle sidebar"
          >
            <svg
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <h1 className="ml-4 text-xl font-semibold text-gray-800">
            AI PRD Writer
          </h1>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4">
          {children}
        </main>
      </div>

      {/* Modals */}
      <ProjectModal 
        isOpen={showProjectModal} 
        onClose={() => {
          setShowProjectModal(false);
          setEditingProject(null);
        }}
        project={editingProject}
      />
      <DocumentModal 
        isOpen={showDocumentModal} 
        onClose={() => setShowDocumentModal(false)} 
      />
      <ChatModal 
        isOpen={showChatModal} 
        onClose={() => setShowChatModal(false)} 
      />
    </div>
  );
}
