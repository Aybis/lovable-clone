import { Router, Request, Response } from 'express';
import { ClaudeAgentService } from '../services/claude-agent.service';
import { DatabaseService } from '../services/database.service';
import { asyncHandler } from '../middleware/error-handler';
import { SSEMessage } from '../types';
import { z } from 'zod';

const router = Router();

// Validation schemas
const generateCodeSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required'),
  userId: z.string().uuid('Valid user ID is required'),
  projectName: z.string().optional(),
  context: z.array(z.string()).optional(),
});

/**
 * POST /api/codegen/generate
 * Generate code from a prompt with SSE streaming
 */
router.post(
  '/generate',
  asyncHandler(async (req: Request, res: Response) => {
    // Validate request body
    const validationResult = generateCodeSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: validationResult.error.errors[0].message,
      });
    }

    const { prompt, userId, projectName, context } = validationResult.data;

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    // Initialize services
    const claudeService = new ClaudeAgentService();
    const isTestUser = userId === '00000000-0000-0000-0000-000000000000';
    const dbService = !isTestUser ? new DatabaseService() : null;

    // SSE stream helper
    const sendSSE = (message: SSEMessage) => {
      res.write(`data: ${JSON.stringify(message)}\n\n`);
    };

    try {
      // Create conversation in DB first
      let conversationId: string;
      let projectId: string;

      // Generate code
      const result = await claudeService.generateCode(
        {
          prompt,
          projectPath: '', // Will be set by service
          context,
        },
        sendSSE // Stream messages to frontend
      );

      projectId = result.projectId;
      conversationId = result.conversationId;

      // Skip database operations for test user
      if (!isTestUser && dbService) {
        // Save project to database
        await dbService.createProject({
          id: projectId,
          user_id: userId,
          name: projectName || `Project ${new Date().toISOString()}`,
          file_path: `workspaces/${projectId}`,
        });

        // Save conversation
        await dbService.createConversation({
          id: conversationId,
          project_id: projectId,
          user_id: userId,
        });

        // Save user message
        await dbService.createMessage({
          conversation_id: conversationId,
          role: 'user',
          content: prompt,
        });

        // Save assistant messages
        for (const msg of result.messages.filter((m) => m.type === 'assistant')) {
          await dbService.createMessage({
            conversation_id: conversationId,
            role: 'assistant',
            content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
          });
        }

        // Save generated files
        for (const file of result.generatedFiles) {
          await dbService.createGeneratedFile({
            project_id: projectId,
            conversation_id: conversationId,
            file_path: file.file_path,
            content: file.content,
            operation: file.operation,
          });
        }
      }

      // Send final success message
      sendSSE({
        type: 'result',
        data: {
          success: true,
          projectId,
          conversationId,
          cost: result.cost,
          usage: result.usage,
          filesGenerated: result.generatedFiles.length,
        },
      });

      res.end();
    } catch (error: any) {
      console.error('Code generation error:', error);
      sendSSE({
        type: 'error',
        content: error.message || 'An error occurred during code generation',
      });
      res.end();
    }
  })
);

/**
 * GET /api/codegen/conversations/:conversationId
 * Get conversation history
 */
router.get(
  '/conversations/:conversationId',
  asyncHandler(async (req: Request, res: Response) => {
    const { conversationId } = req.params;
    const dbService = new DatabaseService();

    const conversation = await dbService.getConversation(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    const messages = await dbService.listMessages(conversationId);

    res.json({
      success: true,
      conversation,
      messages,
    });
  })
);

/**
 * GET /api/codegen/projects/:projectId
 * Get project details and generated files
 */
router.get(
  '/projects/:projectId',
  asyncHandler(async (req: Request, res: Response) => {
    const { projectId } = req.params;
    const dbService = new DatabaseService();

    const project = await dbService.getProject(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    const conversations = await dbService.listConversations(projectId);
    const files = await dbService.listGeneratedFiles(projectId);

    res.json({
      success: true,
      project,
      conversations,
      files,
    });
  })
);

/**
 * GET /api/codegen/projects
 * List all projects for a user
 */
router.get(
  '/projects',
  asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    const dbService = new DatabaseService();
    const projects = await dbService.listProjects(userId);

    res.json({
      success: true,
      projects,
    });
  })
);

/**
 * GET /api/codegen/workspace/:projectId/files
 * List all files in a project workspace (from filesystem)
 */
router.get(
  '/workspace/:projectId/files',
  asyncHandler(async (req: Request, res: Response) => {
    const { projectId } = req.params;
    const fs = require('fs').promises;
    const path = require('path');

    const workspacePath = process.env.WORKSPACES_PATH || '../workspaces';
    const projectPath = path.join(process.cwd(), workspacePath, projectId);

    try {
      // Check if directory exists
      await fs.access(projectPath);

      // Read directory recursively
      const files = await readDirRecursive(projectPath, projectPath);

      res.json({
        success: true,
        projectId,
        files,
      });
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({
          success: false,
          error: 'Project workspace not found',
        });
      }
      throw error;
    }
  })
);

/**
 * GET /api/codegen/workspace/:projectId/file
 * Get content of a specific file in a project workspace
 */
router.get(
  '/workspace/:projectId/file',
  asyncHandler(async (req: Request, res: Response) => {
    const { projectId } = req.params;
    const { filePath } = req.query;

    if (!filePath || typeof filePath !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'File path is required',
      });
    }

    const fs = require('fs').promises;
    const path = require('path');

    const workspacePath = process.env.WORKSPACES_PATH || '../workspaces';
    const fullPath = path.join(process.cwd(), workspacePath, projectId, filePath);

    // Security check: ensure the path is within the project directory
    const projectDir = path.join(process.cwd(), workspacePath, projectId);
    if (!fullPath.startsWith(projectDir)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      });
    }

    try {
      const content = await fs.readFile(fullPath, 'utf-8');

      res.json({
        success: true,
        filePath,
        content,
      });
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({
          success: false,
          error: 'File not found',
        });
      }
      throw error;
    }
  })
);

/**
 * GET /api/codegen/preview/:projectId/*
 * Serve static files from project workspace for preview
 */
router.get('/preview/:projectId/*', (req: Request, res: Response) => {
  const { projectId } = req.params;
  const requestedPath = req.params[0] || 'index.html'; // Default to index.html
  const path = require('path');
  const fs = require('fs');

  const workspacePath = process.env.WORKSPACES_PATH || '../workspaces';
  const projectDir = path.join(process.cwd(), workspacePath, projectId);
  const fullPath = path.join(projectDir, requestedPath);

  // Security check: ensure the path is within the project directory
  if (!fullPath.startsWith(projectDir)) {
    return res.status(403).json({
      success: false,
      error: 'Access denied',
    });
  }

  // Check if file exists
  if (!fs.existsSync(fullPath)) {
    return res.status(404).send('File not found');
  }

  // Check if it's a directory, serve index.html if it exists
  const stats = fs.statSync(fullPath);
  if (stats.isDirectory()) {
    const indexPath = path.join(fullPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    } else {
      return res.status(404).send('No index.html found in directory');
    }
  }

  // Serve the file
  res.sendFile(fullPath);
});

// Helper function to read directory recursively
async function readDirRecursive(dir: string, baseDir: string): Promise<any[]> {
  const fs = require('fs').promises;
  const path = require('path');
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: any[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(baseDir, fullPath);

    if (entry.isDirectory()) {
      const subFiles = await readDirRecursive(fullPath, baseDir);
      files.push(...subFiles);
    } else {
      const stats = await fs.stat(fullPath);
      files.push({
        name: entry.name,
        path: relativePath,
        size: stats.size,
        modified: stats.mtime,
      });
    }
  }

  return files;
}

export default router;
