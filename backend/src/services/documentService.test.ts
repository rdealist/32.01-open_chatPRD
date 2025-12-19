import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  createDocument,
  getDocuments,
  getDocumentsByProject,
  getDocumentById,
  updateDocument,
  deleteDocument,
  documentExists,
} from './documentService.js';
import { createProject, deleteProject, getProjects } from './projectService.js';

/**
 * **Feature: ai-prd-writer, Property 2: 文档CRUD一致性**
 * **Validates: Requirements 3.1, 3.2, 3.4**
 *
 * For any valid document data and associated project:
 * - Creating a document should return the same data when queried and correctly associate with project
 * - Updating a document should return updated content when queried
 * - Deleting a document should return null when queried
 */

// Arbitraries for generating test data
const projectNameArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const projectDescArb = fc.string({ maxLength: 500 });

const documentTitleArb = fc
  .string({ minLength: 1, maxLength: 200 })
  .filter((s) => s.trim().length > 0);

const documentContentArb = fc.string({ maxLength: 5000 });

// Helper to clean up all test data
function cleanupAllTestData() {
  const projects = getProjects();
  for (const p of projects) {
    deleteProject(p.id);
  }
}

describe('Document CRUD Consistency Property Tests', () => {
  // Clean up before and after each test to ensure isolation
  beforeEach(() => {
    cleanupAllTestData();
  });

  afterEach(() => {
    cleanupAllTestData();
  });

  /**
   * **Feature: ai-prd-writer, Property 2: 文档CRUD一致性**
   * **Validates: Requirements 3.1**
   *
   * Create consistency: For any valid document data and associated project,
   * creating a document and then querying it should return the same data
   * with correct project association.
   */
  it('should return same data when querying a created document', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        documentTitleArb,
        documentContentArb,
        (projectName, projectDesc, docTitle, docContent) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create document
            const created = createDocument(project.id, docTitle, docContent);

            // Query by ID
            const queried = getDocumentById(created.id);

            // Verify consistency
            expect(queried).not.toBeNull();
            expect(queried!.id).toBe(created.id);
            expect(queried!.title).toBe(docTitle);
            expect(queried!.content).toBe(docContent);
            expect(queried!.projectId).toBe(project.id);
            expect(queried!.createdAt).toBe(created.createdAt);
            expect(queried!.updatedAt).toBe(created.updatedAt);

            return true;
          } finally {
            // Cleanup this iteration's data (cascade deletes documents)
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 2: 文档CRUD一致性**
   * **Validates: Requirements 3.2**
   *
   * Update consistency: For any valid document, updating it should
   * return the updated content when queried.
   */
  it('should return updated data when querying an updated document', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        documentTitleArb,
        documentContentArb,
        documentTitleArb,
        documentContentArb,
        (projectName, projectDesc, originalTitle, originalContent, newTitle, newContent) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create document
            const created = createDocument(project.id, originalTitle, originalContent);

            // Update document
            const updated = updateDocument(created.id, newTitle, newContent);

            // Verify update returned correct data
            expect(updated).not.toBeNull();
            expect(updated!.id).toBe(created.id);
            expect(updated!.title).toBe(newTitle);
            expect(updated!.content).toBe(newContent);
            expect(updated!.projectId).toBe(project.id);

            // Query and verify consistency
            const queried = getDocumentById(created.id);
            expect(queried).not.toBeNull();
            expect(queried!.title).toBe(newTitle);
            expect(queried!.content).toBe(newContent);

            // createdAt should remain unchanged
            expect(queried!.createdAt).toBe(created.createdAt);

            return true;
          } finally {
            // Cleanup this iteration's data
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 2: 文档CRUD一致性**
   * **Validates: Requirements 3.4**
   *
   * Delete consistency: For any valid document, deleting it should
   * return null when queried afterwards.
   */
  it('should return null when querying a deleted document', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        documentTitleArb,
        documentContentArb,
        (projectName, projectDesc, docTitle, docContent) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create document
            const created = createDocument(project.id, docTitle, docContent);

            // Verify it exists
            expect(documentExists(created.id)).toBe(true);

            // Delete document
            const deleted = deleteDocument(created.id);
            expect(deleted).toBe(true);

            // Query should return null
            const queried = getDocumentById(created.id);
            expect(queried).toBeNull();

            // documentExists should return false
            expect(documentExists(created.id)).toBe(false);

            return true;
          } finally {
            // Cleanup project (in case test fails before document delete)
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 2: 文档CRUD一致性**
   * **Validates: Requirements 3.1**
   *
   * List consistency: Created documents should appear in the document list.
   */
  it('should include created document in document list', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        fc.array(
          fc.record({
            title: documentTitleArb,
            content: documentContentArb,
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (projectName, projectDesc, docInputs) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create documents
            const createdDocs = docInputs.map((d) =>
              createDocument(project.id, d.title, d.content)
            );

            // Get all documents
            const allDocs = getDocuments();

            // Verify all created documents are in the list
            for (const created of createdDocs) {
              const found = allDocs.find((d) => d.id === created.id);
              expect(found).toBeDefined();
              expect(found!.title).toBe(created.title);
              expect(found!.content).toBe(created.content);
              expect(found!.projectId).toBe(project.id);
            }

            return true;
          } finally {
            // Cleanup
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * **Feature: ai-prd-writer, Property 3: 文档项目过滤正确性**
 * **Validates: Requirements 3.3**
 *
 * For any project ID, querying documents by that project should only return
 * documents belonging to that project, not documents from other projects.
 */
describe('Document Project Filtering Property Tests', () => {
  // Clean up before and after each test to ensure isolation
  beforeEach(() => {
    const projects = getProjects();
    for (const p of projects) {
      deleteProject(p.id);
    }
  });

  afterEach(() => {
    const projects = getProjects();
    for (const p of projects) {
      deleteProject(p.id);
    }
  });

  /**
   * **Feature: ai-prd-writer, Property 3: 文档项目过滤正确性**
   * **Validates: Requirements 3.3**
   *
   * For any project ID, getDocumentsByProject should only return documents
   * that belong to that specific project.
   */
  it('should only return documents belonging to the specified project', () => {
    fc.assert(
      fc.property(
        // Generate two different projects
        fc.record({
          name: projectNameArb,
          desc: projectDescArb,
        }),
        fc.record({
          name: projectNameArb,
          desc: projectDescArb,
        }),
        // Generate documents for project 1
        fc.array(
          fc.record({
            title: documentTitleArb,
            content: documentContentArb,
          }),
          { minLength: 1, maxLength: 5 }
        ),
        // Generate documents for project 2
        fc.array(
          fc.record({
            title: documentTitleArb,
            content: documentContentArb,
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (project1Data, project2Data, docs1Inputs, docs2Inputs) => {
          // Create two projects
          const project1 = createProject(project1Data.name, project1Data.desc);
          const project2 = createProject(project2Data.name, project2Data.desc);

          try {
            // Create documents for project 1
            const project1Docs = docs1Inputs.map((d) =>
              createDocument(project1.id, d.title, d.content)
            );

            // Create documents for project 2
            const project2Docs = docs2Inputs.map((d) =>
              createDocument(project2.id, d.title, d.content)
            );

            // Query documents for project 1
            const filteredDocs1 = getDocumentsByProject(project1.id);

            // Verify: all returned documents belong to project 1
            for (const doc of filteredDocs1) {
              expect(doc.projectId).toBe(project1.id);
            }

            // Verify: all project 1 documents are in the result
            for (const created of project1Docs) {
              const found = filteredDocs1.find((d) => d.id === created.id);
              expect(found).toBeDefined();
            }

            // Verify: no project 2 documents are in the result
            for (const created of project2Docs) {
              const found = filteredDocs1.find((d) => d.id === created.id);
              expect(found).toBeUndefined();
            }

            // Query documents for project 2
            const filteredDocs2 = getDocumentsByProject(project2.id);

            // Verify: all returned documents belong to project 2
            for (const doc of filteredDocs2) {
              expect(doc.projectId).toBe(project2.id);
            }

            // Verify: all project 2 documents are in the result
            for (const created of project2Docs) {
              const found = filteredDocs2.find((d) => d.id === created.id);
              expect(found).toBeDefined();
            }

            // Verify: no project 1 documents are in the result
            for (const created of project1Docs) {
              const found = filteredDocs2.find((d) => d.id === created.id);
              expect(found).toBeUndefined();
            }

            return true;
          } finally {
            // Cleanup
            deleteProject(project1.id);
            deleteProject(project2.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 3: 文档项目过滤正确性**
   * **Validates: Requirements 3.3**
   *
   * For a non-existent project ID, getDocumentsByProject should return
   * an empty array.
   */
  it('should return empty array for non-existent project', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        (nonExistentProjectId) => {
          // Query documents for a non-existent project
          const docs = getDocumentsByProject(nonExistentProjectId);

          // Should return empty array
          expect(docs).toEqual([]);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * **Feature: ai-prd-writer, Property 10: 文档导出格式正确性**
 * **Validates: Requirements 3.5**
 *
 * For any document, the exported Markdown content should be consistent
 * with the document's original content.
 */
describe('Document Export Format Correctness Property Tests', () => {
  // Clean up before and after each test to ensure isolation
  beforeEach(() => {
    const projects = getProjects();
    for (const p of projects) {
      deleteProject(p.id);
    }
  });

  afterEach(() => {
    const projects = getProjects();
    for (const p of projects) {
      deleteProject(p.id);
    }
  });

  /**
   * Helper function to simulate document export.
   * This mirrors the export logic in the documents route.
   * The export simply returns the document content as-is.
   */
  function exportDocumentAsMarkdown(documentId: string): { content: string; filename: string } | null {
    const document = getDocumentById(documentId);
    if (!document) {
      return null;
    }
    
    // Generate filename (same logic as in routes/documents.ts)
    const filename = `${document.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')}.md`;
    
    return {
      content: document.content,
      filename,
    };
  }

  /**
   * **Feature: ai-prd-writer, Property 10: 文档导出格式正确性**
   * **Validates: Requirements 3.5**
   *
   * For any document, the exported Markdown content should exactly match
   * the document's original content.
   */
  it('should export document content that matches the original content', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        documentTitleArb,
        documentContentArb,
        (projectName, projectDesc, docTitle, docContent) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create document with specific content
            const created = createDocument(project.id, docTitle, docContent);

            // Export the document
            const exported = exportDocumentAsMarkdown(created.id);

            // Verify export succeeded
            expect(exported).not.toBeNull();

            // Verify exported content matches original content exactly
            expect(exported!.content).toBe(docContent);

            // Verify filename has .md extension
            expect(exported!.filename.endsWith('.md')).toBe(true);

            return true;
          } finally {
            // Cleanup
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 10: 文档导出格式正确性**
   * **Validates: Requirements 3.5**
   *
   * For any document with Markdown formatting, the exported content
   * should preserve all Markdown syntax.
   */
  it('should preserve Markdown formatting in exported content', () => {
    // Generate Markdown content with various formatting elements
    const markdownContentArb = fc.oneof(
      // Headers
      fc.tuple(fc.constantFrom('# ', '## ', '### '), fc.string({ minLength: 1, maxLength: 50 }))
        .map(([prefix, text]) => `${prefix}${text.replace(/\n/g, ' ')}`),
      // Bold/Italic
      fc.string({ minLength: 1, maxLength: 50 })
        .map(text => `**${text.replace(/\*/g, '')}**`),
      // Lists
      fc.array(fc.string({ minLength: 1, maxLength: 30 }), { minLength: 1, maxLength: 5 })
        .map(items => items.map(item => `- ${item.replace(/\n/g, ' ')}`).join('\n')),
      // Code blocks
      fc.string({ minLength: 1, maxLength: 100 })
        .map(code => `\`\`\`\n${code.replace(/`/g, "'")}\n\`\`\``),
      // Mixed content
      fc.string({ maxLength: 500 })
    );

    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        documentTitleArb,
        markdownContentArb,
        (projectName, projectDesc, docTitle, markdownContent) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create document with Markdown content
            const created = createDocument(project.id, docTitle, markdownContent);

            // Export the document
            const exported = exportDocumentAsMarkdown(created.id);

            // Verify export succeeded
            expect(exported).not.toBeNull();

            // Verify exported content preserves Markdown formatting exactly
            expect(exported!.content).toBe(markdownContent);

            return true;
          } finally {
            // Cleanup
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 10: 文档导出格式正确性**
   * **Validates: Requirements 3.5**
   *
   * Export round-trip: For any document, updating content and then exporting
   * should always reflect the latest content.
   */
  it('should export the latest content after document updates', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        documentTitleArb,
        documentContentArb,
        documentTitleArb,
        documentContentArb,
        (projectName, projectDesc, originalTitle, originalContent, newTitle, newContent) => {
          // Create project first
          const project = createProject(projectName, projectDesc);

          try {
            // Create document with original content
            const created = createDocument(project.id, originalTitle, originalContent);

            // Update document with new content
            updateDocument(created.id, newTitle, newContent);

            // Export the document
            const exported = exportDocumentAsMarkdown(created.id);

            // Verify export succeeded
            expect(exported).not.toBeNull();

            // Verify exported content matches the updated content, not original
            expect(exported!.content).toBe(newContent);

            return true;
          } finally {
            // Cleanup
            deleteProject(project.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
