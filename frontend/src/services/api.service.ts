import { GenerateCodeRequest, SSEMessage } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export class APIService {
  /**
   * Generate code with SSE streaming
   * Returns an async generator that yields SSE messages
   */
  async *generateCode(request: GenerateCodeRequest): AsyncGenerator<SSEMessage> {
    const response = await fetch(`${API_BASE_URL}/api/codegen/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (!response.body) {
      throw new Error('Response body is null');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        // Decode the chunk and add to buffer
        buffer += decoder.decode(value, { stream: true });

        // Split by double newlines (SSE message separator)
        const lines = buffer.split('\n\n');

        // Keep the last incomplete line in the buffer
        buffer = lines.pop() || '';

        // Process complete messages
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              yield data as SSEMessage;
            } catch (e) {
              console.error('Failed to parse SSE message:', e);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * Get conversation history
   */
  async getConversation(conversationId: string) {
    const response = await fetch(
      `${API_BASE_URL}/api/codegen/conversations/${conversationId}`
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Get project details
   */
  async getProject(projectId: string) {
    const response = await fetch(`${API_BASE_URL}/api/codegen/projects/${projectId}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * List all projects for a user
   */
  async listProjects(userId: string) {
    const response = await fetch(`${API_BASE_URL}/api/codegen/projects?userId=${userId}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * List all files in a project workspace
   */
  async getProjectFiles(projectId: string) {
    const response = await fetch(
      `${API_BASE_URL}/api/codegen/workspace/${projectId}/files`
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Get content of a specific file
   */
  async getFileContent(projectId: string, filePath: string) {
    const response = await fetch(
      `${API_BASE_URL}/api/codegen/workspace/${projectId}/file?filePath=${encodeURIComponent(
        filePath
      )}`
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }
}

export const apiService = new APIService();
