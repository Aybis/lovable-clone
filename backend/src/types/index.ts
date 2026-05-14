// Core types for the application

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  framework?: string;
  file_path: string;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  project_id: string;
  user_id: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  cost_usd?: number;
  tokens_used?: {
    input_tokens: number;
    output_tokens: number;
  };
  created_at: string;
}

export interface GeneratedFile {
  id: string;
  project_id: string;
  conversation_id: string;
  file_path: string;
  content: string;
  operation: 'create' | 'edit' | 'delete';
  created_at: string;
}

// Claude Agent SDK types
export interface GenerateCodeParams {
  prompt: string;
  projectPath: string;
  conversationId?: string;
  context?: string[];
}

export interface GenerateCodeResult {
  success: boolean;
  projectId: string;
  conversationId: string;
  generatedFiles: GeneratedFile[];
  messages: any[];
  cost?: number;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

// SSE Message types
export type SSEMessageType =
  | 'assistant'
  | 'tool_use'
  | 'tool_result'
  | 'result'
  | 'error';

export interface SSEMessage {
  type: SSEMessageType;
  content?: string;
  data?: any;
}
