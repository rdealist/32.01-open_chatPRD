import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

/**
 * **Feature: ai-prd-writer, Property 6: 写作模式文档同步**
 * **Validates: Requirements 2.3**
 *
 * For any chat with writing mode enabled and a linked document,
 * AI response content should be appended to the document content.
 */

// Simulate the document state
interface Document {
  id: string;
  content: string;
}

// Simulate the writing mode sync logic (extracted from ChatPage.tsx)
function syncContentToDocument(
  writingMode: boolean,
  linkedDocument: Document | null,
  aiContent: string,
  updateDocument: (id: string, data: { content: string }) => void
): void {
  if (writingMode && linkedDocument) {
    updateDocument(linkedDocument.id, {
      content: linkedDocument.content + aiContent
    });
  }
}

// Arbitraries for generating test data
const documentIdArb = fc.uuid();

const documentContentArb = fc.string({ maxLength: 2000 });

const aiResponseContentArb = fc
  .string({ minLength: 1, maxLength: 1000 })
  .filter((s) => s.length > 0);

describe('Writing Mode Document Sync Property Tests', () => {
  /**
   * **Feature: ai-prd-writer, Property 6: 写作模式文档同步**
   * **Validates: Requirements 2.3**
   *
   * When writing mode is enabled and a document is linked,
   * AI response content should be appended to the document.
   */
  it('should append AI response to document when writing mode is enabled', () => {
    fc.assert(
      fc.property(
        documentIdArb,
        documentContentArb,
        aiResponseContentArb,
        (docId, originalContent, aiContent) => {
          // Track the update call
          let updatedContent: string | null = null;
          let updatedDocId: string | null = null;

          const mockUpdateDocument = (id: string, data: { content: string }) => {
            updatedDocId = id;
            updatedContent = data.content;
          };

          const linkedDocument: Document = {
            id: docId,
            content: originalContent,
          };

          // Execute sync with writing mode enabled
          syncContentToDocument(true, linkedDocument, aiContent, mockUpdateDocument);

          // Verify document was updated
          expect(updatedDocId).toBe(docId);
          expect(updatedContent).toBe(originalContent + aiContent);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 6: 写作模式文档同步**
   * **Validates: Requirements 2.3**
   *
   * When writing mode is disabled, AI response should NOT be synced to document.
   */
  it('should NOT sync AI response when writing mode is disabled', () => {
    fc.assert(
      fc.property(
        documentIdArb,
        documentContentArb,
        aiResponseContentArb,
        (docId, originalContent, aiContent) => {
          let updateCalled = false;

          const mockUpdateDocument = () => {
            updateCalled = true;
          };

          const linkedDocument: Document = {
            id: docId,
            content: originalContent,
          };

          // Execute sync with writing mode disabled
          syncContentToDocument(false, linkedDocument, aiContent, mockUpdateDocument);

          // Verify document was NOT updated
          expect(updateCalled).toBe(false);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 6: 写作模式文档同步**
   * **Validates: Requirements 2.3**
   *
   * When no document is linked, AI response should NOT be synced.
   */
  it('should NOT sync AI response when no document is linked', () => {
    fc.assert(
      fc.property(
        aiResponseContentArb,
        (aiContent) => {
          let updateCalled = false;

          const mockUpdateDocument = () => {
            updateCalled = true;
          };

          // Execute sync with no linked document
          syncContentToDocument(true, null, aiContent, mockUpdateDocument);

          // Verify document was NOT updated
          expect(updateCalled).toBe(false);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 6: 写作模式文档同步**
   * **Validates: Requirements 2.3**
   *
   * Multiple AI responses should be appended sequentially to the document.
   */
  it('should append multiple AI responses sequentially', () => {
    fc.assert(
      fc.property(
        documentIdArb,
        documentContentArb,
        fc.array(aiResponseContentArb, { minLength: 1, maxLength: 5 }),
        (docId, originalContent, aiResponses) => {
          // Simulate document state that gets updated
          let currentContent = originalContent;

          const mockUpdateDocument = (_id: string, data: { content: string }) => {
            currentContent = data.content;
          };

          // Simulate multiple AI responses being synced
          for (const aiContent of aiResponses) {
            const linkedDocument: Document = {
              id: docId,
              content: currentContent,
            };
            syncContentToDocument(true, linkedDocument, aiContent, mockUpdateDocument);
          }

          // Verify final content is original + all AI responses concatenated
          const expectedContent = originalContent + aiResponses.join('');
          expect(currentContent).toBe(expectedContent);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: ai-prd-writer, Property 6: 写作模式文档同步**
   * **Validates: Requirements 2.3**
   *
   * Content length after sync should equal original length plus AI response length.
   */
  it('should have correct content length after sync', () => {
    fc.assert(
      fc.property(
        documentIdArb,
        documentContentArb,
        aiResponseContentArb,
        (docId, originalContent, aiContent) => {
          let updatedContent: string | null = null;

          const mockUpdateDocument = (_id: string, data: { content: string }) => {
            updatedContent = data.content;
          };

          const linkedDocument: Document = {
            id: docId,
            content: originalContent,
          };

          syncContentToDocument(true, linkedDocument, aiContent, mockUpdateDocument);

          // Verify content length
          expect(updatedContent).not.toBeNull();
          expect(updatedContent!.length).toBe(originalContent.length + aiContent.length);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
