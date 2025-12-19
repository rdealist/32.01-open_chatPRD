import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useProjectStore, useDocumentStore, useChatStore, useConfigStore, toast } from '../../stores';
import { Project } from '../../types';

interface SidebarProps {
  isOpen: boolean;
  isMobile: boolean;
  onClose: () => void;
  onNewProject: () => void;
  onNewDocument: () => void;
  onNewChat: () => void;
  onEditProject?: (project: Project) => void;
}

export function Sidebar({ 
  isOpen, 
  isMobile, 
  onClose, 
  onNewProject, 
  onNewDocument, 
  onNewChat,
  onEditProject
}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, activeProjectId, fetchProjects, setActiveProject, deleteProject } = useProjectStore();
  const { documents, activeDocumentId, fetchDocuments, setActiveDocument, clearDocuments, deleteDocument } = useDocumentStore();
  const { chats, activeChatId, fetchChats, setActiveChat, clearChats, deleteChat } = useChatStore();
  const { prompts, fetchPrompts } = useConfigStore();
  
  const [expandedSections, setExpandedSections] = useState({
    projects: true,
    documents: true,
    chats: true,
    templates: false,
  });
  
  const [contextMenu, setContextMenu] = useState<{
    type: 'project' | 'document' | 'chat';
    id: string;
    x: number;
    y: number;
  } | null>(null);

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const handleProjectContextMenu = (e: React.MouseEvent, projectId: string) => {
    e.preventDefault();
    setContextMenu({
      type: 'project',
      id: projectId,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm('确定要删除此项目吗？这将同时删除项目下的所有文档和对话。')) {
      try {
        await deleteProject(projectId);
        setContextMenu(null);
        toast.success('项目已删除');
      } catch (err) {
        toast.error('删除失败: ' + (err as Error).message);
      }
    }
  };

  const handleEditProjectClick = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project && onEditProject) {
      onEditProject(project);
    }
    setContextMenu(null);
  };

  const handleDocumentContextMenu = (e: React.MouseEvent, documentId: string) => {
    e.preventDefault();
    setContextMenu({
      type: 'document',
      id: documentId,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleDeleteDocument = async (documentId: string) => {
    if (window.confirm('确定要删除此文档吗？')) {
      try {
        await deleteDocument(documentId);
        setContextMenu(null);
        toast.success('文档已删除');
        if (location.pathname.includes(`/documents/${documentId}`)) {
          navigate('/');
        }
      } catch (err) {
        toast.error('删除失败: ' + (err as Error).message);
      }
    }
  };

  const handleChatContextMenu = (e: React.MouseEvent, chatId: string) => {
    e.preventDefault();
    setContextMenu({
      type: 'chat',
      id: chatId,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleDeleteChat = async (chatId: string) => {
    if (window.confirm('确定要删除此对话吗？')) {
      try {
        await deleteChat(chatId);
        setContextMenu(null);
        toast.success('对话已删除');
        if (location.pathname.includes(`/chats/${chatId}`)) {
          navigate('/');
        }
      } catch (err) {
        toast.error('删除失败: ' + (err as Error).message);
      }
    }
  };

  useEffect(() => {
    fetchProjects();
    fetchPrompts();
  }, [fetchProjects, fetchPrompts]);

  useEffect(() => {
    if (activeProjectId) {
      fetchDocuments(activeProjectId);
      fetchChats(activeProjectId);
    } else {
      clearDocuments();
      clearChats();
    }
  }, [activeProjectId, fetchDocuments, fetchChats, clearDocuments, clearChats]);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleProjectClick = (projectId: string) => {
    setActiveProject(projectId);
    setActiveDocument(null);
    setActiveChat(null);
    navigate('/');
    if (isMobile) onClose();
  };

  const handleDocumentClick = (documentId: string) => {
    setActiveDocument(documentId);
    setActiveChat(null);
    navigate(`/documents/${documentId}`);
    if (isMobile) onClose();
  };

  const handleChatClick = (chatId: string) => {
    setActiveChat(chatId);
    navigate(`/chats/${chatId}`);
    if (isMobile) onClose();
  };

  const handleTemplatesClick = () => {
    navigate('/templates');
    if (isMobile) onClose();
  };

  const handleSettingsClick = () => {
    navigate('/settings');
    if (isMobile) onClose();
  };

  const sidebarClasses = `
    ${isMobile ? 'fixed inset-y-0 left-0 z-30' : 'relative'}
    ${isOpen ? 'translate-x-0' : '-translate-x-full'}
    w-64 bg-white border-r border-gray-200 flex flex-col
    transition-transform duration-300 ease-in-out
  `;

  const isSettingsActive = location.pathname === '/settings';
  const isTemplatesActive = location.pathname === '/templates';

  return (
    <aside className={sidebarClasses}>
      {/* Sidebar header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <span className="font-semibold text-gray-700">导航</span>
        {isMobile && (
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100"
            aria-label="Close sidebar"
          >
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Sidebar content */}
      <div className="flex-1 overflow-y-auto">
        {/* Projects section */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => toggleSection('projects')}
              className="flex items-center text-sm font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
            >
              <svg 
                className={`w-3 h-3 mr-1 transition-transform ${expandedSections.projects ? 'rotate-90' : ''}`} 
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              项目
            </button>
            <button
              onClick={onNewProject}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              aria-label="Add project"
              title="新建项目"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
          {expandedSections.projects && (
            <ul className="space-y-1">
              {projects.map((project) => (
                <li key={project.id}>
                  <button
                    onClick={() => handleProjectClick(project.id)}
                    onContextMenu={(e) => handleProjectContextMenu(e, project.id)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors group ${
                      activeProjectId === project.id
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center min-w-0">
                        <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                        <span className="truncate">{project.name}</span>
                      </div>
                      <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleProjectContextMenu(e, project.id);
                          }}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
              {projects.length === 0 && (
                <li className="px-3 py-2 text-sm text-gray-400">暂无项目</li>
              )}
            </ul>
          )}
        </div>

        {/* Documents section (only show when project is selected) */}
        {activeProjectId && (
          <div className="p-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <button
                onClick={() => toggleSection('documents')}
                className="flex items-center text-sm font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
              >
                <svg 
                  className={`w-3 h-3 mr-1 transition-transform ${expandedSections.documents ? 'rotate-90' : ''}`} 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                文档
              </button>
              <button
                onClick={onNewDocument}
                className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                aria-label="Add document"
                title="新建文档"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
            {expandedSections.documents && (
              <ul className="space-y-1">
                {documents.map((doc) => (
                  <li key={doc.id}>
                    <button
                      onClick={() => handleDocumentClick(doc.id)}
                      onContextMenu={(e) => handleDocumentContextMenu(e, doc.id)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors group ${
                        activeDocumentId === doc.id
                          ? 'bg-green-50 text-green-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center min-w-0">
                          <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span className="truncate">{doc.title}</span>
                        </div>
                        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDocumentContextMenu(e, doc.id);
                            }}
                            className="p-1 hover:bg-gray-200 rounded"
                          >
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
                {documents.length === 0 && (
                  <li className="px-3 py-2 text-sm text-gray-400">暂无文档</li>
                )}
              </ul>
            )}
          </div>
        )}

        {/* Chats section (only show when project is selected) */}
        {activeProjectId && (
          <div className="p-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <button
                onClick={() => toggleSection('chats')}
                className="flex items-center text-sm font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
              >
                <svg 
                  className={`w-3 h-3 mr-1 transition-transform ${expandedSections.chats ? 'rotate-90' : ''}`} 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                对话
              </button>
              <button
                onClick={onNewChat}
                className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                aria-label="Add chat"
                title="新建对话"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
            {expandedSections.chats && (
              <ul className="space-y-1">
                {chats.map((chat) => (
                  <li key={chat.id}>
                    <button
                      onClick={() => handleChatClick(chat.id)}
                      onContextMenu={(e) => handleChatContextMenu(e, chat.id)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors group ${
                        activeChatId === chat.id
                          ? 'bg-purple-50 text-purple-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center min-w-0">
                          <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          <span className="truncate">{chat.title}</span>
                        </div>
                        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleChatContextMenu(e, chat.id);
                            }}
                            className="p-1 hover:bg-gray-200 rounded"
                          >
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
                {chats.length === 0 && (
                  <li className="px-3 py-2 text-sm text-gray-400">暂无对话</li>
                )}
              </ul>
            )}
          </div>
        )}

        {/* Templates section */}
        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => toggleSection('templates')}
              className="flex items-center text-sm font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
            >
              <svg 
                className={`w-3 h-3 mr-1 transition-transform ${expandedSections.templates ? 'rotate-90' : ''}`} 
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              提示词模板
            </button>
            <button
              onClick={handleTemplatesClick}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              aria-label="Manage templates"
              title="管理模板"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
          {expandedSections.templates && (
            <ul className="space-y-1">
              {prompts.map((prompt) => (
                <li key={prompt.id}>
                  <div className="px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                      </svg>
                      <span className="truncate">{prompt.name}</span>
                      {prompt.isDefault && (
                        <span className="ml-2 px-1.5 py-0.5 text-xs bg-blue-100 text-blue-600 rounded">
                          默认
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
              {prompts.length === 0 && (
                <li className="px-3 py-2 text-sm text-gray-400">暂无模板</li>
              )}
              <li>
                <button
                  onClick={handleTemplatesClick}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    isTemplatesActive
                      ? 'bg-blue-50 text-blue-700 font-medium'
                      : 'text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  管理模板 →
                </button>
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Sidebar footer */}
      <div className="p-4 border-t border-gray-200">
        <button 
          onClick={handleSettingsClick}
          className={`w-full flex items-center px-3 py-2 text-sm rounded-md transition-colors ${
            isSettingsActive
              ? 'bg-gray-100 text-gray-900 font-medium'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          设置
        </button>
      </div>

      {/* Context Menu */}
      {contextMenu && contextMenu.type === 'project' && (
        <div
          className="fixed bg-white rounded-md shadow-lg border border-gray-200 py-1 z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => handleEditProjectClick(contextMenu.id)}
            className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            编辑项目
          </button>
          <button
            onClick={() => handleDeleteProject(contextMenu.id)}
            className="w-full px-4 py-2 text-sm text-left text-red-600 hover:bg-red-50 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            删除项目
          </button>
        </div>
      )}

      {contextMenu && contextMenu.type === 'document' && (
        <div
          className="fixed bg-white rounded-md shadow-lg border border-gray-200 py-1 z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              handleDocumentClick(contextMenu.id);
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            编辑文档
          </button>
          <button
            onClick={() => handleDeleteDocument(contextMenu.id)}
            className="w-full px-4 py-2 text-sm text-left text-red-600 hover:bg-red-50 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            删除文档
          </button>
        </div>
      )}

      {contextMenu && contextMenu.type === 'chat' && (
        <div
          className="fixed bg-white rounded-md shadow-lg border border-gray-200 py-1 z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              handleChatClick(contextMenu.id);
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            打开对话
          </button>
          <button
            onClick={() => handleDeleteChat(contextMenu.id)}
            className="w-full px-4 py-2 text-sm text-left text-red-600 hover:bg-red-50 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            删除对话
          </button>
        </div>
      )}
    </aside>
  );
}
