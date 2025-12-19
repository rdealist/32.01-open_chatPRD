import { useState, useEffect } from 'react';
import { useConfigStore, toast } from '../stores';
import { configApi } from '../services/api';
import { ModelInfo } from '../types';

export function SettingsPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">设置</h1>
      <AIConfigForm />
      <HelpSection />
      <DataImportExport />
    </div>
  );
}

function HelpSection() {
  return (
    <div className="mt-6 bg-blue-50 rounded-lg p-4">
      <h3 className="text-sm font-medium text-blue-800 mb-2">获取 API 密钥</h3>
      <ul className="text-sm text-blue-700 space-y-1">
        <li>
          <a 
            href="https://platform.openai.com/api-keys" 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline hover:text-blue-900"
          >
            OpenAI API 密钥 →
          </a>
        </li>
        <li>
          <a 
            href="https://aistudio.google.com/app/apikey" 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline hover:text-blue-900"
          >
            Google AI Studio API 密钥 →
          </a>
        </li>
      </ul>
    </div>
  );
}

function AIConfigForm() {
  const { config, fetchConfig, updateConfig, validateConfig } = useConfigStore();
  
  const [provider, setProvider] = useState<'openai' | 'gemini'>('openai');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [validationResult, setValidationResult] = useState<{ valid: boolean; message?: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  useEffect(() => {
    if (config) {
      setProvider(config.provider);
      setApiKey(config.apiKey);
      setModel(config.model);
      setBaseUrl(config.baseUrl || '');
    }
  }, [config]);

  useEffect(() => {
    setModels([]);
    setModel('');
    setValidationResult(null);
  }, [provider]);

  const handleFetchModels = async () => {
    if (!apiKey) {
      setConfigError('请先输入 API 密钥');
      return;
    }
    
    setIsFetchingModels(true);
    setConfigError(null);
    
    try {
      const fetchedModels = await configApi.getModels(
        provider,
        apiKey,
        provider === 'openai' ? baseUrl : undefined
      );
      setModels(fetchedModels);
      if (fetchedModels.length > 0 && !fetchedModels.find(m => m.id === model)) {
        setModel(fetchedModels[0].id);
      }
      toast.success('模型列表获取成功');
    } catch (err) {
      setConfigError((err as Error).message || '获取模型列表失败');
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleValidate = async () => {
    if (!model) {
      setConfigError('请先选择模型');
      return;
    }
    
    setIsValidating(true);
    setValidationResult(null);
    setConfigError(null);
    
    try {
      const result = await validateConfig({
        provider,
        apiKey,
        model,
        baseUrl: baseUrl || null
      });
      setValidationResult(result);
    } catch (err) {
      setValidationResult({ valid: false, message: (err as Error).message });
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = async () => {
    if (!model) {
      setConfigError('请先选择模型');
      return;
    }
    
    setIsSaving(true);
    setSaveSuccess(false);
    setConfigError(null);
    
    try {
      await updateConfig({
        provider,
        apiKey,
        model,
        baseUrl: baseUrl || null
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setConfigError((err as Error).message || '保存配置失败');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">AI 模型配置</h2>

      {/* Provider Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          AI 提供商
        </label>
        <div className="flex space-x-4">
          <label className="flex items-center">
            <input
              type="radio"
              name="provider"
              value="openai"
              checked={provider === 'openai'}
              onChange={() => setProvider('openai')}
              className="w-4 h-4 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-gray-700">OpenAI</span>
          </label>
          <label className="flex items-center">
            <input
              type="radio"
              name="provider"
              value="gemini"
              checked={provider === 'gemini'}
              onChange={() => setProvider('gemini')}
              className="w-4 h-4 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-gray-700">Google Gemini</span>
          </label>
        </div>
      </div>

      {/* Base URL (OpenAI only) */}
      {provider === 'openai' && (
        <div className="mb-6">
          <label htmlFor="baseUrl" className="block text-sm font-medium text-gray-700 mb-2">
            自定义端点 (可选)
          </label>
          <input
            id="baseUrl"
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="https://api.openai.com/v1"
          />
          <p className="mt-1 text-xs text-gray-500">
            留空使用默认 OpenAI 端点，或输入自定义 API 端点地址
          </p>
        </div>
      )}

      {/* API Key */}
      <div className="mb-6">
        <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-2">
          API 密钥 <span className="text-red-500">*</span>
        </label>
        <div className="flex space-x-2">
          <input
            id="apiKey"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder={provider === 'openai' ? 'sk-...' : 'AIza...'}
          />
          <button
            onClick={handleFetchModels}
            disabled={isFetchingModels || !apiKey}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isFetchingModels ? (
              <span className="flex items-center">
                <svg className="animate-spin w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                获取中
              </span>
            ) : '获取模型'}
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {provider === 'openai' 
            ? '从 OpenAI 控制台获取 API 密钥，然后点击"获取模型"按钮加载可用模型列表' 
            : '从 Google AI Studio 获取 API 密钥，然后点击"获取模型"按钮加载可用模型列表'}
        </p>
      </div>

      {/* Model Selection */}
      <div className="mb-6">
        <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-2">
          模型 <span className="text-red-500">*</span>
        </label>
        {models.length > 0 ? (
          <select
            id="model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        ) : (
          <div className="w-full px-3 py-2 border border-gray-200 rounded-md bg-gray-50 text-gray-500 text-sm">
            请先输入 API 密钥并点击"获取模型"按钮
          </div>
        )}
      </div>

      {/* Error Message */}
      {configError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{configError}</p>
        </div>
      )}

      {/* Validation Result */}
      {validationResult && (
        <div className={`mb-4 p-3 rounded-md ${
          validationResult.valid 
            ? 'bg-green-50 border border-green-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          <p className={`text-sm ${validationResult.valid ? 'text-green-600' : 'text-red-600'}`}>
            {validationResult.valid 
              ? '✓ API连接验证成功' 
              : `✗ ${validationResult.message || '配置验证失败'}`}
          </p>
        </div>
      )}

      {/* Success Message */}
      {saveSuccess && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
          <p className="text-sm text-green-600">✓ 配置已保存</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3">
        <button
          onClick={handleValidate}
          disabled={isValidating || !apiKey || !model}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isValidating ? (
            <span className="flex items-center">
              <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              验证中...
            </span>
          ) : '验证配置'}
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving || !apiKey || !model}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <span className="flex items-center">
              <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              保存中...
            </span>
          ) : '保存配置'}
        </button>
      </div>
    </div>
  );
}

// Data Import/Export Component
function DataImportExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/export');
      if (!response.ok) throw new Error('导出失败');
      
      const data = await response.json();
      const exportData = data.data;
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-prd-writer-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('数据导出成功');
    } catch (err) {
      toast.error('导出失败: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportError(null);
    setImportSuccess(false);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || '导入失败');
      }

      setImportSuccess(true);
      setTimeout(() => {
        setImportSuccess(false);
        window.location.reload(); // Reload to refresh all data
      }, 2000);
    } catch (err) {
      setImportError((err as Error).message);
    } finally {
      setIsImporting(false);
      // Reset file input
      e.target.value = '';
    }
  };

  return (
    <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">数据管理</h2>
      
      <div className="space-y-4">
        {/* Export */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <h3 className="font-medium text-gray-900">导出数据</h3>
            <p className="text-sm text-gray-500 mt-1">
              导出所有项目、文档、对话和配置为 JSON 文件
            </p>
          </div>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 flex items-center"
          >
            {isExporting ? (
              <>
                <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                导出中...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                导出 JSON
              </>
            )}
          </button>
        </div>

        {/* Import */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <h3 className="font-medium text-gray-900">导入数据</h3>
            <p className="text-sm text-gray-500 mt-1">
              从 JSON 文件导入项目、文档和对话
            </p>
          </div>
          <label className={`px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer flex items-center ${isImporting ? 'opacity-50 cursor-not-allowed' : ''}`}>
            {isImporting ? (
              <>
                <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                导入中...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                选择文件
              </>
            )}
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              disabled={isImporting}
              className="hidden"
            />
          </label>
        </div>

        {/* Import Error */}
        {importError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">导入失败: {importError}</p>
          </div>
        )}

        {/* Import Success */}
        {importSuccess && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-600">✓ 数据导入成功，页面即将刷新...</p>
          </div>
        )}
      </div>

      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
        <p className="text-sm text-yellow-700">
          <strong>注意：</strong>导入数据会合并到现有数据中，不会覆盖已有内容。建议在导入前先导出备份。
        </p>
      </div>
    </div>
  );
}
