import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentStore, useProjectStore } from '../../stores';
import { Document } from '../../types';

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  document?: Document | null; // For editing existing document
}

export function DocumentModal({ isOpen, onClose, document }: DocumentModalProps) {
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { activeProjectId } = useProjectStore();
  const { createDocument, updateDocument, setActiveDocument } = useDocumentStore();

  const isEditing = !!document;

  useEffect(() => {
    if (document) {
      setTitle(document.title);
    } else {
      setTitle('');
    }
    setError(null);
  }, [document, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setError('文档标题不能为空');
      return;
    }

    if (!activeProjectId && !isEditing) {
      setError('请先选择一个项目');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (isEditing && document) {
        await updateDocument(document.id, { title: title.trim() });
      } else {
        const newDocument = await createDocument({ 
          projectId: activeProjectId!, 
          title: title.trim(),
          content: ''
        });
        setActiveDocument(newDocument.id);
        navigate(`/documents/${newDocument.id}`);
      }
      onClose();
    } catch (err) {
      setError((err as Error).message || '操作失败，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-25 transition-opacity"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {isEditing ? '编辑文档' : '新建文档'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="document-title" className="block text-sm font-medium text-gray-700 mb-1">
                  文档标题 <span className="text-red-500">*</span>
                </label>
                <input
                  id="document-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="输入文档标题"
                  autoFocus
                />
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {error}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? '处理中...' : (isEditing ? '保存' : '创建')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
