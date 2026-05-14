// SSE Message types
export type SSEMessageType = 'assistant' | 'tool_use' | 'tool_result' | 'result' | 'error';

export interface SSEMessage {
  type: SSEMessageType;
  content?: string;
  data?: any;
}

// Conversation types
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  projectId: string;
  messages: Message[];
  createdAt: string;
}

// Project types
export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// Generation state
export interface GenerationState {
  isGenerating: boolean;
  currentMessage: string;
  messages: Message[];
  cost: number;
  tokensUsed: {
    input: number;
    output: number;
  };
  error: string | null;
  projectId: string | null;
}

// API types
export interface GenerateCodeRequest {
  prompt: string;
  userId: string;
  projectName?: string;
  context?: string[];
}

export interface GenerateCodeResponse {
  success: boolean;
  projectId: string;
  conversationId: string;
  cost?: number;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
  filesGenerated: number;
}
