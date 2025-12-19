import { useState, useEffect } from 'react';
import { useConfigStore, toast } from '../stores';
import { PromptTemplate } from '../types';

export function TemplatesPage() {
  const { prompts, fetchPrompts, createPrompt, updatePrompt, deletePrompt } = useConfigStore();
  
  const [editingTemplate, setEditingTemplate] = useState<PromptTemplate | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const resetForm = () => {
    setName('');
    setContent('');
    setEditingTemplate(null);
    setIsCreating(false);
    setError(null);
  };

  const handleEdit = (template: PromptTemplate) => {
    setEditingTemplate(template);
    setName(template.name);
    setContent(template.content);
    setIsCreating(false);
    setError(null);
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingTemplate(null);
    setName('');
    setContent('');
    setError(null);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('模板名称不能为空');
      return;
    }
    if (!content.trim()) {
      setError('模板内容不能为空');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      if (editingTemplate) {
        await updatePrompt(editingTemplate.id, { name: name.trim(), content: content.trim() });
      } else {
        await createPrompt({ name: name.trim(), content: content.trim() });
      }
      resetForm();
    } catch (err) {
      setError((err as Error).message || '保存失败');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const template = prompts.find(p => p.id === id);
    if (template?.isDefault) {
      toast.warning('默认模板不能删除');
      return;
    }
    
    if (!window.confirm('确定要删除此模板吗？')) return;

    try {
      await deletePrompt(id);
      toast.success('模板已删除');
      if (editingTemplate?.id === id) {
        resetForm();
      }
    } catch (err) {
      toast.error('删除失败: ' + (err as Error).message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">提示词模板管理</h1>
        <button
          onClick={handleCreate}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 flex items-center"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          新建模板
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Template List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">模板列表</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {prompts.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                暂无模板，点击"新建模板"创建
              </div>
            ) : (
              prompts.map((template) => (
                <div
                  key={template.id}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    editingTemplate?.id === template.id ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => handleEdit(template)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center min-w-0">
                      <svg className="w-5 h-5 mr-3 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                      </svg>
                      <div className="min-w-0">
                        <div className="flex items-center">
                          <span className="font-medium text-gray-900 truncate">{template.name}</span>
                          {template.isDefault && (
                            <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-600 rounded">
                              默认
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 truncate mt-1">
                          {template.content.substring(0, 50)}...
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(template.id);
                      }}
                      disabled={template.isDefault}
                      className={`p-2 rounded hover:bg-gray-200 ${
                        template.isDefault ? 'text-gray-300 cursor-not-allowed' : 'text-red-500'
                      }`}
                      title={template.isDefault ? '默认模板不能删除' : '删除模板'}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Template Editor */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">
              {isCreating ? '新建模板' : editingTemplate ? '编辑模板' : '选择模板'}
            </h2>
          </div>
          
          {(isCreating || editingTemplate) ? (
            <div className="p-4">
              <div className="mb-4">
                <label htmlFor="template-name" className="block text-sm font-medium text-gray-700 mb-1">
                  模板名称 <span className="text-red-500">*</span>
                </label>
                <input
                  id="template-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="输入模板名称"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="template-content" className="block text-sm font-medium text-gray-700 mb-1">
                  模板内容 <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="template-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={12}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                  placeholder="输入提示词内容...&#10;&#10;例如：&#10;你是一个专业的产品经理，帮助用户编写高质量的PRD文档。&#10;请按照以下格式输出：&#10;1. 产品概述&#10;2. 用户需求&#10;3. 功能列表&#10;..."
                />
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="flex justify-end space-x-3">
                <button
                  onClick={resetForm}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <span className="flex items-center">
                      <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      保存中...
                    </span>
                  ) : '保存'}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
              <p>从左侧选择一个模板进行编辑</p>
              <p className="text-sm mt-2">或点击"新建模板"创建新的提示词模板</p>
            </div>
          )}
        </div>
      </div>

      {/* Help Section */}
      <div className="mt-6 bg-blue-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-800 mb-2">提示词模板说明</h3>
        <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
          <li>提示词模板用于定义AI的行为和输出风格</li>
          <li>在对话中选择模板后，模板内容将作为系统提示词发送给AI</li>
          <li>默认模板不能删除，但可以编辑</li>
          <li>建议为不同类型的文档创建专门的模板</li>
        </ul>
      </div>
    </div>
  );
}
