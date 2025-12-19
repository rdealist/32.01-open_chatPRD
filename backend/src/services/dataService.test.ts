import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { exportData, importData, clearAllData, ExportData } from './dataService.js';
import { createProject, getProjects, deleteProject } from './projectService.js';
import { createDocument, getDocuments, deleteDocument } from './documentService.js';
import { createPrompt, getPrompts, deletePrompt } from './promptService.js';

/**
 * **Feature: ai-prd-writer, Property 7: 数据导入导出往返一致性**
 * **Validates: Requirements 7.4, 7.5**
 * 
 * For any system data (projects, documents, prompts), 
 * exporting and then importing should produce equivalent data.
 */

// Arbitraries for generating test data
const projectNameArb = fc.string({ minLength: 1, maxLength: 100 })
  .filter(s => s.trim().length > 0);

const projectDescArb = fc.string({ maxLength: 500 });

const documentTitleArb = fc.string({ minLength: 1, maxLength: 200 })
  .filter(s => s.trim().length > 0);

const documentContentArb = fc.string({ maxLength: 5000 });

const promptNameArb = fc.string({ minLength: 1, maxLength: 100 })
  .filter(s => s.trim().length > 0);

const promptContentArb = fc.string({ minLength: 1, maxLength: 2000 })
  .filter(s => s.trim().length > 0);

// Helper to clean up test data
function cleanupTestData() {
  // Delete all non-default data
  const projects = getProjects();
  for (const p of projects) {
    deleteProject(p.id);
  }
  
  const prompts = getPrompts().filter(p => !p.isDefault);
  for (const p of prompts) {
    deletePrompt(p.id);
  }
}

describe('Data Import/Export Round-Trip Property Tests', () => {
  beforeEach(() => {
    cleanupTestData();
  });

  afterEach(() => {
    cleanupTestData();
  });

  /**
   * **Feature: ai-prd-writer, Property 7: 数据导入导出往返一致性**
   * **Validates: Requirements 7.4, 7.5**
   */
  it('should preserve project data through export/import round-trip', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: projectNameArb,
            description: projectDescArb,
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (projectInputs) => {
          // Setup: Create projects
          cleanupTestData();
          const createdProjects = projectInputs.map(p => 
            createProject(p.name, p.description)
          );

          // Export data
          const exported = exportData();

          // Clear and re-import
          cleanupTestData();
          const importResult = importData(exported);

          // Verify import succeeded
          expect(importResult.success).toBe(true);
          expect(importResult.errors).toHaveLength(0);

          // Verify data equivalence
          const reimportedProjects = getProjects();
          
          expect(reimportedProjects.length).toBe(createdProjects.length);
          
          for (const original of createdProjects) {
            const reimported = reimportedProjects.find(p => p.id === original.id);
            expect(reimported).toBeDefined();
            expect(reimported!.name).toBe(original.name);
            expect(reimported!.description).toBe(original.description);
            expect(reimported!.createdAt).toBe(original.createdAt);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 7: 数据导入导出往返一致性**
   * **Validates: Requirements 7.4, 7.5**
   */
  it('should preserve document data through export/import round-trip', () => {
    fc.assert(
      fc.property(
        fc.record({
          projectName: projectNameArb,
          projectDesc: projectDescArb,
        }),
        fc.array(
          fc.record({
            title: documentTitleArb,
            content: documentContentArb,
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (projectInput, docInputs) => {
          // Setup: Create project and documents
          cleanupTestData();
          const project = createProject(projectInput.projectName, projectInput.projectDesc);
          const createdDocs = docInputs.map(d => 
            createDocument(project.id, d.title, d.content)
          );

          // Export data
          const exported = exportData();

          // Clear and re-import
          cleanupTestData();
          const importResult = importData(exported);

          // Verify import succeeded
          expect(importResult.success).toBe(true);
          expect(importResult.errors).toHaveLength(0);

          // Verify data equivalence
          const reimportedDocs = getDocuments();
          
          expect(reimportedDocs.length).toBe(createdDocs.length);
          
          for (const original of createdDocs) {
            const reimported = reimportedDocs.find(d => d.id === original.id);
            expect(reimported).toBeDefined();
            expect(reimported!.title).toBe(original.title);
            expect(reimported!.content).toBe(original.content);
            expect(reimported!.projectId).toBe(original.projectId);
            expect(reimported!.createdAt).toBe(original.createdAt);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 7: 数据导入导出往返一致性**
   * **Validates: Requirements 7.4, 7.5**
   */
  it('should preserve prompt template data through export/import round-trip', () => {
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
          // Setup: Create prompts (non-default)
          cleanupTestData();
          const createdPrompts = promptInputs.map(p => 
            createPrompt(p.name, p.content, false)
          );

          // Export data
          const exported = exportData();

          // Clear and re-import
          cleanupTestData();
          const importResult = importData(exported);

          // Verify import succeeded
          expect(importResult.success).toBe(true);
          expect(importResult.errors).toHaveLength(0);

          // Verify data equivalence (excluding default prompts)
          const reimportedPrompts = getPrompts().filter(p => !p.isDefault);
          
          expect(reimportedPrompts.length).toBe(createdPrompts.length);
          
          for (const original of createdPrompts) {
            const reimported = reimportedPrompts.find(p => p.id === original.id);
            expect(reimported).toBeDefined();
            expect(reimported!.name).toBe(original.name);
            expect(reimported!.content).toBe(original.content);
            expect(reimported!.isDefault).toBe(false);
            expect(reimported!.createdAt).toBe(original.createdAt);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 7: 数据导入导出往返一致性**
   * **Validates: Requirements 7.4, 7.5**
   * 
   * Combined test: Full system data round-trip
   */
  it('should preserve complete system data through export/import round-trip', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: projectNameArb,
            description: projectDescArb,
            documents: fc.array(
              fc.record({
                title: documentTitleArb,
                content: documentContentArb,
              }),
              { minLength: 0, maxLength: 3 }
            ),
          }),
          { minLength: 1, maxLength: 3 }
        ),
        fc.array(
          fc.record({
            name: promptNameArb,
            content: promptContentArb,
          }),
          { minLength: 0, maxLength: 3 }
        ),
        (projectInputs, promptInputs) => {
          // Setup: Create all data
          cleanupTestData();
          
          const createdProjects: Array<{ project: ReturnType<typeof createProject>, docs: ReturnType<typeof createDocument>[] }> = [];
          
          for (const pInput of projectInputs) {
            const project = createProject(pInput.name, pInput.description);
            const docs = pInput.documents.map(d => 
              createDocument(project.id, d.title, d.content)
            );
            createdProjects.push({ project, docs });
          }
          
          const createdPrompts = promptInputs.map(p => 
            createPrompt(p.name, p.content, false)
          );

          // Export data
          const exported = exportData();

          // Clear and re-import
          cleanupTestData();
          const importResult = importData(exported);

          // Verify import succeeded
          expect(importResult.success).toBe(true);
          expect(importResult.errors).toHaveLength(0);

          // Verify projects
          const reimportedProjects = getProjects();
          expect(reimportedProjects.length).toBe(createdProjects.length);
          
          for (const { project: original } of createdProjects) {
            const reimported = reimportedProjects.find(p => p.id === original.id);
            expect(reimported).toBeDefined();
            expect(reimported!.name).toBe(original.name);
            expect(reimported!.description).toBe(original.description);
          }

          // Verify documents
          const reimportedDocs = getDocuments();
          const allOriginalDocs = createdProjects.flatMap(p => p.docs);
          expect(reimportedDocs.length).toBe(allOriginalDocs.length);
          
          for (const original of allOriginalDocs) {
            const reimported = reimportedDocs.find(d => d.id === original.id);
            expect(reimported).toBeDefined();
            expect(reimported!.title).toBe(original.title);
            expect(reimported!.content).toBe(original.content);
            expect(reimported!.projectId).toBe(original.projectId);
          }

          // Verify prompts
          const reimportedPrompts = getPrompts().filter(p => !p.isDefault);
          expect(reimportedPrompts.length).toBe(createdPrompts.length);
          
          for (const original of createdPrompts) {
            const reimported = reimportedPrompts.find(p => p.id === original.id);
            expect(reimported).toBeDefined();
            expect(reimported!.name).toBe(original.name);
            expect(reimported!.content).toBe(original.content);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
