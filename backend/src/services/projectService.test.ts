import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  projectExists,
} from './projectService.js';
import { createDocument, getDocumentsByProject } from './documentService.js';

/**
 * **Feature: ai-prd-writer, Property 1: 项目CRUD一致性**
 * **Validates: Requirements 1.2, 1.4, 1.5**
 *
 * For any valid project data:
 * - Creating a project should return the same data when queried
 * - Updating a project should return updated data when queried
 * - Deleting a project should return null when queried and cascade delete related documents
 */

// Arbitraries for generating test data
const projectNameArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const projectDescArb = fc.string({ maxLength: 500 });

const documentTitleArb = fc
  .string({ minLength: 1, maxLength: 200 })
  .filter((s) => s.trim().length > 0);

const documentContentArb = fc.string({ maxLength: 1000 });

// Helper to clean up all test data
function cleanupAllTestData() {
  const projects = getProjects();
  for (const p of projects) {
    deleteProject(p.id);
  }
}

describe('Project CRUD Consistency Property Tests', () => {
  // Clean up before and after each test to ensure isolation
  beforeEach(() => {
    cleanupAllTestData();
  });

  afterEach(() => {
    cleanupAllTestData();
  });

  /**
   * **Feature: ai-prd-writer, Property 1: 项目CRUD一致性**
   * **Validates: Requirements 1.2**
   *
   * Create consistency: For any valid project data, creating a project
   * and then querying it should return the same data.
   */
  it('should return same data when querying a created project', () => {
    fc.assert(
      fc.property(projectNameArb, projectDescArb, (name, description) => {
        // Create project
        const created = createProject(name, description);

        try {
          // Query by ID
          const queried = getProjectById(created.id);

          // Verify consistency
          expect(queried).not.toBeNull();
          expect(queried!.id).toBe(created.id);
          expect(queried!.name).toBe(name);
          expect(queried!.description).toBe(description);
          expect(queried!.createdAt).toBe(created.createdAt);
          expect(queried!.updatedAt).toBe(created.updatedAt);

          return true;
        } finally {
          // Cleanup this iteration's data
          deleteProject(created.id);
        }
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 1: 项目CRUD一致性**
   * **Validates: Requirements 1.4**
   *
   * Update consistency: For any valid project, updating it should
   * return the updated data when queried.
   */
  it('should return updated data when querying an updated project', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        projectDescArb,
        projectNameArb,
        projectDescArb,
        (originalName, originalDesc, newName, newDesc) => {
          // Create project
          const created = createProject(originalName, originalDesc);

          try {
            // Update project
            const updated = updateProject(created.id, newName, newDesc);

            // Verify update returned correct data
            expect(updated).not.toBeNull();
            expect(updated!.id).toBe(created.id);
            expect(updated!.name).toBe(newName);
            expect(updated!.description).toBe(newDesc);

            // Query and verify consistency
            const queried = getProjectById(created.id);
            expect(queried).not.toBeNull();
            expect(queried!.name).toBe(newName);
            expect(queried!.description).toBe(newDesc);

            // createdAt should remain unchanged
            expect(queried!.createdAt).toBe(created.createdAt);

            return true;
          } finally {
            // Cleanup this iteration's data
            deleteProject(created.id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 1: 项目CRUD一致性**
   * **Validates: Requirements 1.5**
   *
   * Delete consistency: For any valid project, deleting it should
   * return null when queried afterwards.
   */
  it('should return null when querying a deleted project', () => {
    fc.assert(
      fc.property(projectNameArb, projectDescArb, (name, description) => {
        // Create project
        const created = createProject(name, description);

        // Verify it exists
        expect(projectExists(created.id)).toBe(true);

        // Delete project
        const deleted = deleteProject(created.id);
        expect(deleted).toBe(true);

        // Query should return null
        const queried = getProjectById(created.id);
        expect(queried).toBeNull();

        // projectExists should return false
        expect(projectExists(created.id)).toBe(false);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 1: 项目CRUD一致性**
   * **Validates: Requirements 1.5**
   *
   * Cascade delete: For any project with associated documents,
   * deleting the project should also delete all associated documents.
   */
  it('should cascade delete associated documents when project is deleted', () => {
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
        (name, description, docInputs) => {
          // Create project
          const project = createProject(name, description);

          try {
            // Create associated documents
            const createdDocs = docInputs.map((d) =>
              createDocument(project.id, d.title, d.content)
            );

            // Verify documents exist
            const docsBeforeDelete = getDocumentsByProject(project.id);
            expect(docsBeforeDelete.length).toBe(createdDocs.length);

            // Delete project
            const deleted = deleteProject(project.id);
            expect(deleted).toBe(true);

            // Verify project is deleted
            expect(getProjectById(project.id)).toBeNull();

            // Verify all associated documents are deleted (cascade)
            const docsAfterDelete = getDocumentsByProject(project.id);
            expect(docsAfterDelete.length).toBe(0);

            return true;
          } finally {
            // Cleanup in case test fails before delete
            if (projectExists(project.id)) {
              deleteProject(project.id);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 1: 项目CRUD一致性**
   * **Validates: Requirements 1.2**
   *
   * List consistency: Created projects should appear in the project list.
   */
  it('should include created project in project list', () => {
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
          // Create projects
          const createdProjects = projectInputs.map((p) =>
            createProject(p.name, p.description)
          );

          try {
            // Get all projects
            const allProjects = getProjects();

            // Verify all created projects are in the list
            for (const created of createdProjects) {
              const found = allProjects.find((p) => p.id === created.id);
              expect(found).toBeDefined();
              expect(found!.name).toBe(created.name);
              expect(found!.description).toBe(created.description);
            }

            return true;
          } finally {
            // Cleanup
            for (const p of createdProjects) {
              deleteProject(p.id);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
