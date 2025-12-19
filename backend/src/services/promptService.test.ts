import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  createPrompt,
  getPrompts,
  getPromptById,
  updatePrompt,
  deletePrompt,
  promptExists,
} from './promptService.js';
import db from '../db/index.js';

/**
 * **Feature: ai-prd-writer, Property 4: 提示词模板CRUD一致性**
 * **Validates: Requirements 5.1, 5.3, 5.4**
 *
 * For any valid prompt template data:
 * - Creating a template should return the same data when queried
 * - Updating a template should return updated content when queried
 * - Deleting a template should return null when queried
 */

// Arbitraries for generating test data
const promptNameArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const promptContentArb = fc
  .string({ minLength: 1, maxLength: 5000 })
  .filter((s) => s.trim().length > 0);

// Helper to clean up all test data (except the original default prompt)
function cleanupAllTestData() {
  const prompts = getPrompts();
  for (const p of prompts) {
    // Keep only the original default prompt (default-prd)
    if (p.id !== 'default-prd') {
      // For test-created default prompts, bypass deletePrompt protection
      if (p.isDefault) {
        db.prepare('DELETE FROM prompt_templates WHERE id = ?').run(p.id);
      } else {
        deletePrompt(p.id);
      }
    }
  }
}

describe('Prompt Template CRUD Consistency Property Tests', () => {
  // Clean up before and after each test to ensure isolation
  beforeEach(() => {
    cleanupAllTestData();
  });

  afterEach(() => {
    cleanupAllTestData();
  });

  /**
   * **Feature: ai-prd-writer, Property 4: 提示词模板CRUD一致性**
   * **Validates: Requirements 5.1**
   *
   * Create consistency: For any valid prompt template data, creating a template
   * and then querying it should return the same data.
   */
  it('should return same data when querying a created prompt template', () => {
    fc.assert(
      fc.property(promptNameArb, promptContentArb, (name, content) => {
        // Create prompt template (non-default)
        const created = createPrompt(name, content, false);

        try {
          // Query by ID
          const queried = getPromptById(created.id);

          // Verify consistency
          expect(queried).not.toBeNull();
          expect(queried!.id).toBe(created.id);
          expect(queried!.name).toBe(name);
          expect(queried!.content).toBe(content);
          expect(queried!.isDefault).toBe(false);
          expect(queried!.createdAt).toBe(created.createdAt);
          expect(queried!.updatedAt).toBe(created.updatedAt);

          return true;
        } finally {
          // Cleanup this iteration's data
          deletePrompt(created.id);
        }
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 4: 提示词模板CRUD一致性**
   * **Validates: Requirements 5.3**
   *
   * Update consistency: For any valid prompt template, updating it should
   * return the updated content when queried.
   */
  it('should return updated data when querying an updated prompt template', () => {
    fc.assert(
      fc.property(
        promptNameArb,
        promptContentArb,
        promptNameArb,
        promptContentArb,
        (originalName, originalContent, newName, newContent) => {
          // Create prompt template
          const created = createPrompt(originalName, originalContent, false);

          try {
            // Update prompt template
            const updated = updatePrompt(created.id, newName, newContent);

            // Verify update returned correct data
            expect(updated).not.toBeNull();
            expect(updated!.id).toBe(created.id);
            expect(updated!.name).toBe(newName);
            expect(updated!.content).toBe(newContent);

            // Query and verify consistency
            const queried = getPromptById(created.id);
            expect(queried).not.toBeNull();
            expect(queried!.name).toBe(newName);
            expect(queried!.content).toBe(newContent);

            // createdAt should remain unchanged
            expect(queried!.createdAt).toBe(created.createdAt);

            return true;
          } finally {
            // Cleanup this iteration's data
            deletePrompt(created.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 4: 提示词模板CRUD一致性**
   * **Validates: Requirements 5.4**
   *
   * Delete consistency: For any valid non-default prompt template, deleting it should
   * return null when queried afterwards.
   */
  it('should return null when querying a deleted prompt template', () => {
    fc.assert(
      fc.property(promptNameArb, promptContentArb, (name, content) => {
        // Create prompt template (non-default)
        const created = createPrompt(name, content, false);

        // Verify it exists
        expect(promptExists(created.id)).toBe(true);

        // Delete prompt template
        const deleted = deletePrompt(created.id);
        expect(deleted).toBe(true);

        // Query should return null
        const queried = getPromptById(created.id);
        expect(queried).toBeNull();

        // promptExists should return false
        expect(promptExists(created.id)).toBe(false);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 4: 提示词模板CRUD一致性**
   * **Validates: Requirements 5.1**
   *
   * List consistency: Created prompt templates should appear in the prompt list.
   */
  it('should include created prompt template in prompt list', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: promptNameArb,
            content: promptContentArb,
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (promptInputs) => {
          // Create prompt templates
          const createdPrompts = promptInputs.map((p) =>
            createPrompt(p.name, p.content, false)
          );

          try {
            // Get all prompts
            const allPrompts = getPrompts();

            // Verify all created prompts are in the list
            for (const created of createdPrompts) {
              const found = allPrompts.find((p) => p.id === created.id);
              expect(found).toBeDefined();
              expect(found!.name).toBe(created.name);
              expect(found!.content).toBe(created.content);
            }

            return true;
          } finally {
            // Cleanup
            for (const p of createdPrompts) {
              deletePrompt(p.id);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 4: 提示词模板CRUD一致性**
   * **Validates: Requirements 5.4**
   *
   * Default prompt protection: Default prompts should not be deletable.
   */
  it('should not allow deleting default prompt templates', () => {
    fc.assert(
      fc.property(promptNameArb, promptContentArb, (name, content) => {
        // Create a default prompt template
        const created = createPrompt(name, content, true);

        // Verify it exists
        expect(promptExists(created.id)).toBe(true);
        expect(created.isDefault).toBe(true);

        // Attempt to delete should fail
        const deleted = deletePrompt(created.id);
        expect(deleted).toBe(false);

        // Prompt should still exist
        const queried = getPromptById(created.id);
        expect(queried).not.toBeNull();
        expect(queried!.id).toBe(created.id);

        return true;
      }),
      { numRuns: 100 }
    );
  });
});
