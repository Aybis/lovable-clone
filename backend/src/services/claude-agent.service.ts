import Anthropic from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import * as fs from 'fs/promises';
import { GenerateCodeParams, GenerateCodeResult, SSEMessage } from '../types';

// Define file operation tools
const FILE_TOOLS: Anthropic.Tool[] = [
  {
    name: 'write_file',
    description: 'Write content to a file. Creates the file if it doesn\'t exist, overwrites if it does.',
    input_schema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'The path to the file to write (relative to project root)',
        },
        content: {
          type: 'string',
          description: 'The content to write to the file',
        },
      },
      required: ['file_path', 'content'],
    },
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file',
    input_schema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'The path to the file to read (relative to project root)',
        },
      },
      required: ['file_path'],
    },
  },
];

export class ClaudeAgentService {
  private client: Anthropic;
  private workspacesPath: string;

  constructor(apiKey?: string, workspacesPath?: string) {
    const key = apiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) {
      throw new Error('ANTHROPIC_API_KEY is required');
    }

    this.client = new Anthropic({ apiKey: key });
    this.workspacesPath = workspacesPath || process.env.WORKSPACES_PATH || '../workspaces';
  }

  /**
   * Generate code from a natural language prompt
   * Uses Claude with tool calling to actually write files
   */
  async generateCode(
    params: GenerateCodeParams,
    onStream?: (message: SSEMessage) => void
  ): Promise<GenerateCodeResult> {
    const projectId = uuidv4();
    const conversationId = params.conversationId || uuidv4();
    const projectPath = path.join(process.cwd(), this.workspacesPath, projectId);

    // Ensure project directory exists
    await fs.mkdir(projectPath, { recursive: true });

    const messages: Anthropic.MessageParam[] = [
      {
        role: 'user',
        content: this.buildPrompt(params.prompt, params.context),
      },
    ];

    const generatedFiles: any[] = [];
    let totalCost = 0;
    let totalUsage = { input_tokens: 0, output_tokens: 0 };
    const allMessages: any[] = [];

    try {
      // Agentic loop: keep calling Claude until it's done
      let continueLoop = true;
      let iterations = 0;
      const maxIterations = 10;

      while (continueLoop && iterations < maxIterations) {
        iterations++;

        // Call Claude with streaming
        const response = await this.client.messages.create({
          model: 'claude-sonnet-4-5-20250929',
          max_tokens: 8192,
          tools: FILE_TOOLS,
          messages: messages,
          stream: false, // We'll handle our own streaming via onStream callback
        });

        // Track usage and cost
        if (response.usage) {
          totalUsage.input_tokens += response.usage.input_tokens;
          totalUsage.output_tokens += response.usage.output_tokens;
          // Approximate cost: $3/MTok input, $15/MTok output for Sonnet 4.5
          totalCost += (response.usage.input_tokens / 1_000_000) * 3;
          totalCost += (response.usage.output_tokens / 1_000_000) * 15;
        }

        allMessages.push(response);

        // Stream assistant response
        if (onStream) {
          for (const content of response.content) {
            if (content.type === 'text') {
              onStream({
                type: 'assistant',
                content: content.text,
              });
            }
          }
        }

        // Check if Claude wants to use tools
        const toolUses = response.content.filter(
          (content): content is Anthropic.ToolUseBlock => content.type === 'tool_use'
        );

        if (toolUses.length === 0) {
          // No more tools to use, we're done
          continueLoop = false;
          break;
        }

        // Execute each tool use
        const toolResults: Anthropic.ToolResultBlockParam[] = [];

        for (const toolUse of toolUses) {
          if (onStream) {
            onStream({
              type: 'tool_use',
              data: {
                tool: toolUse.name,
                input: toolUse.input,
              },
            });
          }

          try {
            const result = await this.executeTool(
              toolUse.name,
              toolUse.input as any,
              projectPath
            );

            toolResults.push({
              type: 'tool_result',
              tool_use_id: toolUse.id,
              content: result,
            });

            // Track generated files
            if (toolUse.name === 'write_file') {
              const input = toolUse.input as { file_path: string; content: string };
              generatedFiles.push({
                id: uuidv4(),
                project_id: projectId,
                conversation_id: conversationId,
                file_path: input.file_path,
                content: input.content,
                operation: 'create',
                created_at: new Date().toISOString(),
              });
            }

            if (onStream) {
              onStream({
                type: 'tool_result',
                data: {
                  tool: toolUse.name,
                  result: result.substring(0, 200), // Truncate for display
                },
              });
            }
          } catch (error: any) {
            toolResults.push({
              type: 'tool_result',
              tool_use_id: toolUse.id,
              content: `Error: ${error.message}`,
              is_error: true,
            });
          }
        }

        // Add assistant response and tool results to conversation
        messages.push({
          role: 'assistant',
          content: response.content,
        });

        messages.push({
          role: 'user',
          content: toolResults,
        });
      }

      return {
        success: true,
        projectId,
        conversationId,
        generatedFiles,
        messages: allMessages,
        cost: totalCost,
        usage: totalUsage,
      };
    } catch (error: any) {
      if (onStream) {
        onStream({
          type: 'error',
          content: error.message || 'An error occurred during code generation',
        });
      }
      throw error;
    }
  }

  /**
   * Execute a tool (file operation)
   */
  private async executeTool(
    toolName: string,
    input: any,
    projectPath: string
  ): Promise<string> {
    switch (toolName) {
      case 'write_file': {
        const { file_path, content } = input;
        const fullPath = path.join(projectPath, file_path);

        // Ensure parent directory exists
        await fs.mkdir(path.dirname(fullPath), { recursive: true });

        // Write file
        await fs.writeFile(fullPath, content, 'utf-8');

        return `Successfully wrote ${content.length} characters to ${file_path}`;
      }

      case 'read_file': {
        const { file_path } = input;
        const fullPath = path.join(projectPath, file_path);

        // Read file
        const content = await fs.readFile(fullPath, 'utf-8');

        return content;
      }

      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  /**
   * Build prompt with optional context
   */
  private buildPrompt(userPrompt: string, context?: string[]): string {
    let prompt = userPrompt;

    if (context && context.length > 0) {
      prompt = `Context files: ${context.join(', ')}\n\n${userPrompt}`;
    }

    // Add instructions for file creation
    prompt += '\n\nPlease create all necessary files using the write_file tool. Make sure to create complete, working code.';

    return prompt;
  }
}
