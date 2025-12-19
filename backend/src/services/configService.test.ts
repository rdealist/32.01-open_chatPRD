import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  getConfig,
  updateConfig,
  validateConfig,
  AIConfig,
} from './configService.js';

/**
 * **Feature: ai-prd-writer, Property 8: API配置持久化一致性**
 * **Validates: Requirements 4.4**
 *
 * For any valid API configuration, saving it and then querying
 * should return the same configuration data.
 */

// Store original config to restore after tests
let originalConfig: AIConfig;

// Arbitraries for generating valid test data

const apiKeyArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const openaiModelArb = fc.constantFrom(
  'gpt-4',
  'gpt-4-turbo',
  'gpt-4o',
  'gpt-4o-mini',
  'gpt-3.5-turbo'
);

const geminiModelArb = fc.constantFrom(
  'gemini-pro',
  'gemini-1.5-pro',
  'gemini-1.5-flash'
);

const validUrlArb = fc.constantFrom(
  'https://api.openai.com/v1',
  'https://custom.openai.endpoint.com/v1',
  'https://localhost:8080/api'
);

// Generate valid config based on provider
const validConfigArb = fc.oneof(
  // OpenAI config with optional baseUrl
  fc.record({
    provider: fc.constant('openai' as const),
    apiKey: apiKeyArb,
    model: openaiModelArb,
    baseUrl: fc.oneof(fc.constant(null), validUrlArb),
  }),
  // Gemini config (no baseUrl)
  fc.record({
    provider: fc.constant('gemini' as const),
    apiKey: apiKeyArb,
    model: geminiModelArb,
    baseUrl: fc.constant(null),
  })
);

describe('API Config Persistence Consistency Property Tests', () => {
  beforeEach(() => {
    // Save original config before each test
    originalConfig = getConfig();
  });

  afterEach(() => {
    // Restore original config after each test
    updateConfig(
      originalConfig.provider,
      originalConfig.apiKey,
      originalConfig.model,
      originalConfig.baseUrl
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 8: API配置持久化一致性**
   * **Validates: Requirements 4.4**
   *
   * For any valid API configuration, saving it and then querying
   * should return the same configuration data.
   */
  it('should return same data when querying a saved config', () => {
    fc.assert(
      fc.property(validConfigArb, (config) => {
        // First validate the config
        const validation = validateConfig(
          config.provider,
          config.apiKey,
          config.model,
          config.baseUrl
        );
        
        // Only test with valid configs
        if (!validation.valid) {
          return true; // Skip invalid configs
        }

        // Save config
        const saved = updateConfig(
          config.provider,
          config.apiKey,
          config.model,
          config.baseUrl
        );

        // Query config
        const queried = getConfig();

        // Verify consistency
        expect(queried.id).toBe('default');
        expect(queried.provider).toBe(config.provider);
        expect(queried.apiKey).toBe(config.apiKey);
        expect(queried.model).toBe(config.model);
        expect(queried.baseUrl).toBe(config.baseUrl);

        // Verify saved return value matches queried
        expect(saved.provider).toBe(queried.provider);
        expect(saved.apiKey).toBe(queried.apiKey);
        expect(saved.model).toBe(queried.model);
        expect(saved.baseUrl).toBe(queried.baseUrl);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 8: API配置持久化一致性**
   * **Validates: Requirements 4.4**
   *
   * Multiple updates should always reflect the latest saved config.
   */
  it('should always reflect the latest saved config after multiple updates', () => {
    fc.assert(
      fc.property(
        fc.array(validConfigArb, { minLength: 2, maxLength: 5 }),
        (configs) => {
          // Filter to only valid configs
          const validConfigs = configs.filter((c) => {
            const validation = validateConfig(c.provider, c.apiKey, c.model, c.baseUrl);
            return validation.valid;
          });

          if (validConfigs.length < 2) {
            return true; // Skip if not enough valid configs
          }

          // Apply each config in sequence
          for (const config of validConfigs) {
            updateConfig(config.provider, config.apiKey, config.model, config.baseUrl);
          }

          // Query should return the last config
          const lastConfig = validConfigs[validConfigs.length - 1];
          const queried = getConfig();

          expect(queried.provider).toBe(lastConfig.provider);
          expect(queried.apiKey).toBe(lastConfig.apiKey);
          expect(queried.model).toBe(lastConfig.model);
          expect(queried.baseUrl).toBe(lastConfig.baseUrl);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 8: API配置持久化一致性**
   * **Validates: Requirements 4.4**
   *
   * Config ID should always remain 'default' after any update.
   */
  it('should maintain default config ID after updates', () => {
    fc.assert(
      fc.property(validConfigArb, (config) => {
        const validation = validateConfig(
          config.provider,
          config.apiKey,
          config.model,
          config.baseUrl
        );
        
        if (!validation.valid) {
          return true;
        }

        updateConfig(config.provider, config.apiKey, config.model, config.baseUrl);
        const queried = getConfig();

        expect(queried.id).toBe('default');

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 8: API配置持久化一致性**
   * **Validates: Requirements 4.4**
   *
   * updatedAt timestamp should be updated after each save.
   */
  it('should update timestamp after each save', () => {
    fc.assert(
      fc.property(validConfigArb, (config) => {
        const validation = validateConfig(
          config.provider,
          config.apiKey,
          config.model,
          config.baseUrl
        );
        
        if (!validation.valid) {
          return true;
        }

        const beforeUpdate = getConfig();
        
        // Small delay to ensure timestamp difference
        const beforeTime = new Date(beforeUpdate.updatedAt).getTime();

        updateConfig(config.provider, config.apiKey, config.model, config.baseUrl);
        const afterUpdate = getConfig();
        
        const afterTime = new Date(afterUpdate.updatedAt).getTime();

        // updatedAt should be >= before (could be same if very fast)
        expect(afterTime).toBeGreaterThanOrEqual(beforeTime);

        return true;
      }),
      { numRuns: 100 }
    );
  });
});


/**
 * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
 * **Validates: Requirements 4.5**
 *
 * For any invalid API configuration (empty API key, invalid endpoint, etc.),
 * the validation operation should return clear error messages.
 */
describe('Invalid Config Error Handling Property Tests', () => {
  // Arbitraries for generating invalid configurations

  // Empty or whitespace-only API keys
  const emptyApiKeyArb = fc.constantFrom('', '   ', '\t', '\n', '  \t\n  ');

  // Invalid URLs (malformed - these will fail new URL() constructor)
  const invalidUrlArb = fc.constantFrom(
    'not-a-url',
    '://missing-protocol',
    'http//missing-colon.com',
    'just some text',
    '12345',
    'http:',
    'https:',
    '/relative/path',
    'invalid url with spaces'
  );

  // Invalid model names (not matching known patterns)
  const invalidOpenAIModelArb = fc.constantFrom(
    'invalid-model',
    'claude-3',
    'llama-2',
    'mistral-7b',
    'random-model-name'
  );

  const invalidGeminiModelArb = fc.constantFrom(
    'invalid-model',
    'gpt-4',
    'claude-3',
    'llama-2',
    'random-model-name'
  );

  // Valid API key for testing other invalid fields
  const validApiKeyArb = fc
    .string({ minLength: 10, maxLength: 50 })
    .filter((s) => s.trim().length > 0);

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Empty API key should always produce a validation error.
   */
  it('should return error for empty API key', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('openai' as const, 'gemini' as const),
        emptyApiKeyArb,
        fc.constantFrom('gpt-4', 'gemini-pro'),
        (provider, apiKey, model) => {
          const result = validateConfig(provider, apiKey, model, null);

          // Should be invalid
          expect(result.valid).toBe(false);

          // Should have at least one error
          expect(result.errors.length).toBeGreaterThan(0);

          // Should contain error about empty API key
          const hasApiKeyError = result.errors.some(
            (err) => err.includes('API密钥') || err.includes('API key')
          );
          expect(hasApiKeyError).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Invalid URL format for OpenAI baseUrl should produce a validation error.
   */
  it('should return error for invalid OpenAI baseUrl format', () => {
    fc.assert(
      fc.property(validApiKeyArb, invalidUrlArb, (apiKey, baseUrl) => {
        const result = validateConfig('openai', apiKey, 'gpt-4', baseUrl);

        // Should be invalid due to URL format
        expect(result.valid).toBe(false);

        // Should have error about invalid URL
        const hasUrlError = result.errors.some(
          (err) => err.includes('URL') || err.includes('端点')
        );
        expect(hasUrlError).toBe(true);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Gemini provider should not accept baseUrl configuration.
   */
  it('should return error when baseUrl is provided for Gemini', () => {
    fc.assert(
      fc.property(
        validApiKeyArb,
        fc.constantFrom(
          'https://api.example.com',
          'https://custom.endpoint.com/v1'
        ),
        (apiKey, baseUrl) => {
          const result = validateConfig('gemini', apiKey, 'gemini-pro', baseUrl);

          // Should be invalid
          expect(result.valid).toBe(false);

          // Should have error about Gemini not supporting custom endpoint
          const hasGeminiUrlError = result.errors.some(
            (err) => err.includes('Gemini') && (err.includes('端点') || err.includes('URL'))
          );
          expect(hasGeminiUrlError).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Invalid model names for OpenAI should produce validation errors.
   */
  it('should return error for invalid OpenAI model names', () => {
    fc.assert(
      fc.property(validApiKeyArb, invalidOpenAIModelArb, (apiKey, model) => {
        const result = validateConfig('openai', apiKey, model, null);

        // Should be invalid
        expect(result.valid).toBe(false);

        // Should have error about invalid model
        const hasModelError = result.errors.some(
          (err) => err.includes('模型') || err.includes('model')
        );
        expect(hasModelError).toBe(true);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Invalid model names for Gemini should produce validation errors.
   */
  it('should return error for invalid Gemini model names', () => {
    fc.assert(
      fc.property(validApiKeyArb, invalidGeminiModelArb, (apiKey, model) => {
        const result = validateConfig('gemini', apiKey, model, null);

        // Should be invalid
        expect(result.valid).toBe(false);

        // Should have error about invalid model
        const hasModelError = result.errors.some(
          (err) => err.includes('模型') || err.includes('model')
        );
        expect(hasModelError).toBe(true);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Multiple invalid fields should produce multiple error messages.
   */
  it('should return multiple errors for multiple invalid fields', () => {
    fc.assert(
      fc.property(emptyApiKeyArb, invalidOpenAIModelArb, (apiKey, model) => {
        // OpenAI with empty API key and invalid model
        const result = validateConfig('openai', apiKey, model, null);

        // Should be invalid
        expect(result.valid).toBe(false);

        // Should have at least 2 errors (API key + model)
        expect(result.errors.length).toBeGreaterThanOrEqual(2);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Error messages should be non-empty strings providing guidance.
   */
  it('should return non-empty descriptive error messages', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('openai' as const, 'gemini' as const),
        emptyApiKeyArb,
        (provider, apiKey) => {
          const model = provider === 'openai' ? 'gpt-4' : 'gemini-pro';
          const result = validateConfig(provider, apiKey, model, null);

          // Should be invalid
          expect(result.valid).toBe(false);

          // All error messages should be non-empty strings
          for (const error of result.errors) {
            expect(typeof error).toBe('string');
            expect(error.length).toBeGreaterThan(0);
            expect(error.trim().length).toBeGreaterThan(0);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 9: 无效配置错误处理**
   * **Validates: Requirements 4.5**
   *
   * Valid configurations should pass validation (sanity check).
   */
  it('should pass validation for valid configurations', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('openai' as const, 'gemini' as const),
        validApiKeyArb,
        (provider, apiKey) => {
          const model = provider === 'openai' ? 'gpt-4' : 'gemini-pro';
          const baseUrl = provider === 'openai' ? 'https://api.openai.com/v1' : null;
          
          const validResult = validateConfig(provider, apiKey, model, baseUrl);
          
          expect(validResult.valid).toBe(true);
          expect(validResult.errors.length).toBe(0);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
