import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  createChat,
  getChatById,
  deleteChat,
  addMessage,
  getMessagesByChat,
  getMessageCount,
} from './chatService.js';
import { createProject, deleteProject, getProjects } from './projectService.js';

/**
 * **Feature: ai-prd-writer, Property 5: 对话上下文完整性**
 * **Validates: Requirements 2.4, 2.5**
 *
 * For any chat session:
 * - Adding messages should preserve all messages in the chat history
 * - Messages should be returned in the order they were added (chronological order)
 */

// Arbitraries for generating test data
const messageRoleArb = fc.constantFrom('user', 'assistant', 'system') as fc.Arbitrary<'user' | 'assistant' | 'system'>;

const messageContentArb = fc
  .string({ minLength: 1, maxLength: 500 })
  .filter((s) => s.trim().length > 0);

const chatTitleArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const projectNameArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

// Helper to clean up all test data
function cleanupAllTestData() {
  const projects = getProjects();
  for (const p of projects) {
    deleteProject(p.id);
  }
}

describe('Chat Context Completeness Property Tests', () => {
  // Clean up before and after each test to ensure isolation
  beforeEach(() => {
    cleanupAllTestData();
  });

  afterEach(() => {
    cleanupAllTestData();
  });

  /**
   * **Feature: ai-prd-writer, Property 5: 对话上下文完整性**
   * **Validates: Requirements 2.4, 2.5**
   *
   * Message completeness: For any sequence of messages added to a chat,
   * querying the chat history should return all messages with correct content.
   */
  it('should preserve all messages when querying chat history', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        chatTitleArb,
        fc.array(
          fc.record({
            role: messageRoleArb,
            content: messageContentArb,
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (projectName, chatTitle, messageInputs) => {
          // Create project and chat
          const project = createProject(projectName);
          const chat = createChat(project.id, chatTitle);

          try {
            // Add messages
            const addedMessages = messageInputs.map((m) =>
              addMessage(chat.id, m.role, m.content)
            );

            // Query chat history
            const history = getMessagesByChat(chat.id);

            // Verify all messages are present
            expect(history.length).toBe(addedMessages.length);

            // Verify each message content matches
            for (let i = 0; i < addedMessages.length; i++) {
              const added = addedMessages[i];
              const found = history.find((h) => h.id === added.id);
              
              expect(found).toBeDefined();
              expect(found!.chatId).toBe(chat.id);
              expect(found!.role).toBe(added.role);
              expect(found!.content).toBe(added.content);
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

  /**
   * **Feature: ai-prd-writer, Property 5: 对话上下文完整性**
   * **Validates: Requirements 2.4**
   *
   * Message order: For any sequence of messages added to a chat,
   * querying the chat history should return messages in the order they were added.
   */
  it('should return messages in chronological order (order added)', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        chatTitleArb,
        fc.array(
          fc.record({
            role: messageRoleArb,
            content: messageContentArb,
          }),
          { minLength: 2, maxLength: 10 }
        ),
        (projectName, chatTitle, messageInputs) => {
          // Create project and chat
          const project = createProject(projectName);
          const chat = createChat(project.id, chatTitle);

          try {
            // Add messages sequentially
            const addedMessages = messageInputs.map((m) =>
              addMessage(chat.id, m.role, m.content)
            );

            // Query chat history
            const history = getMessagesByChat(chat.id);

            // Verify order matches addition order
            expect(history.length).toBe(addedMessages.length);
            
            for (let i = 0; i < addedMessages.length; i++) {
              expect(history[i].id).toBe(addedMessages[i].id);
              expect(history[i].role).toBe(addedMessages[i].role);
              expect(history[i].content).toBe(addedMessages[i].content);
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

  /**
   * **Feature: ai-prd-writer, Property 5: 对话上下文完整性**
   * **Validates: Requirements 2.5**
   *
   * Message count consistency: The message count should match
   * the number of messages in the chat history.
   */
  it('should have consistent message count', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        chatTitleArb,
        fc.array(
          fc.record({
            role: messageRoleArb,
            content: messageContentArb,
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (projectName, chatTitle, messageInputs) => {
          // Create project and chat
          const project = createProject(projectName);
          const chat = createChat(project.id, chatTitle);

          try {
            // Add messages
            for (const m of messageInputs) {
              addMessage(chat.id, m.role, m.content);
            }

            // Verify count matches
            const count = getMessageCount(chat.id);
            const history = getMessagesByChat(chat.id);

            expect(count).toBe(messageInputs.length);
            expect(history.length).toBe(messageInputs.length);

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
   * **Feature: ai-prd-writer, Property 5: 对话上下文完整性**
   * **Validates: Requirements 2.4**
   *
   * Context preservation across queries: Multiple queries to the same chat
   * should return the same message history.
   */
  it('should return consistent history across multiple queries', () => {
    fc.assert(
      fc.property(
        projectNameArb,
        chatTitleArb,
        fc.array(
          fc.record({
            role: messageRoleArb,
            content: messageContentArb,
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (projectName, chatTitle, messageInputs) => {
          // Create project and chat
          const project = createProject(projectName);
          const chat = createChat(project.id, chatTitle);

          try {
            // Add messages
            for (const m of messageInputs) {
              addMessage(chat.id, m.role, m.content);
            }

            // Query multiple times
            const history1 = getMessagesByChat(chat.id);
            const history2 = getMessagesByChat(chat.id);
            const history3 = getMessagesByChat(chat.id);

            // Verify all queries return same results
            expect(history1.length).toBe(history2.length);
            expect(history2.length).toBe(history3.length);

            for (let i = 0; i < history1.length; i++) {
              expect(history1[i].id).toBe(history2[i].id);
              expect(history2[i].id).toBe(history3[i].id);
              expect(history1[i].content).toBe(history2[i].content);
              expect(history2[i].content).toBe(history3[i].content);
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
