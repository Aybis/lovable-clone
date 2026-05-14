import { useState, useCallback } from 'react';
import { apiService } from '../services/api.service';
import { GenerationState, Message, GenerateCodeRequest } from '../types';

const TEMP_USER_ID = '00000000-0000-0000-0000-000000000000'; // For demo purposes

export const useCodeGeneration = () => {
  const [state, setState] = useState<GenerationState>({
    isGenerating: false,
    currentMessage: '',
    messages: [],
    cost: 0,
    tokensUsed: { input: 0, output: 0 },
    error: null,
    projectId: null,
  });

  const generateCode = useCallback(async (prompt: string, projectName?: string) => {
    // Reset state
    setState({
      isGenerating: true,
      currentMessage: '',
      messages: [],
      cost: 0,
      tokensUsed: { input: 0, output: 0 },
      error: null,
      projectId: null,
    });

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      messages: [userMessage],
    }));

    const request: GenerateCodeRequest = {
      prompt,
      userId: TEMP_USER_ID, // TODO: Replace with actual user ID from auth
      projectName,
    };

    try {
      let currentAssistantMessage = '';

      // Stream responses from API
      for await (const message of apiService.generateCode(request)) {
        switch (message.type) {
          case 'assistant':
            // Accumulate assistant messages
            if (message.content) {
              currentAssistantMessage += message.content;
              setState((prev) => ({
                ...prev,
                currentMessage: currentAssistantMessage,
              }));
            }
            break;

          case 'tool_use':
            // Show tool usage
            const toolMessage: Message = {
              id: Date.now().toString() + Math.random(),
              role: 'system',
              content: `Using tool: ${message.data?.tool}`,
              timestamp: new Date().toISOString(),
            };
            setState((prev) => ({
              ...prev,
              messages: [...prev.messages, toolMessage],
            }));
            break;

          case 'result':
            // Final result with cost and usage
            const assistantMessage: Message = {
              id: Date.now().toString(),
              role: 'assistant',
              content: currentAssistantMessage || 'Code generated successfully!',
              timestamp: new Date().toISOString(),
            };

            setState((prev) => ({
              ...prev,
              messages: [...prev.messages, assistantMessage],
              currentMessage: '',
              cost: message.data?.cost || 0,
              tokensUsed: {
                input: message.data?.usage?.input_tokens || 0,
                output: message.data?.usage?.output_tokens || 0,
              },
              projectId: message.data?.projectId || null,
              isGenerating: false,
            }));
            break;

          case 'error':
            // Handle errors
            setState((prev) => ({
              ...prev,
              error: message.content || 'An error occurred',
              isGenerating: false,
            }));
            break;
        }
      }
    } catch (error: any) {
      setState((prev) => ({
        ...prev,
        error: error.message || 'Failed to generate code',
        isGenerating: false,
      }));
    }
  }, []);

  const reset = useCallback(() => {
    setState({
      isGenerating: false,
      currentMessage: '',
      messages: [],
      cost: 0,
      tokensUsed: { input: 0, output: 0 },
      error: null,
      projectId: null,
    });
  }, []);

  return {
    ...state,
    generateCode,
    reset,
  };
};
