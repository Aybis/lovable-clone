# Lovable Clone - AI Code Generator

A powerful AI-powered code generation platform built with the Claude Agent SDK. Generate complete projects from natural language descriptions with real-time streaming, conversation history, and cost tracking.

## Features

- **AI Code Generation**: Describe what you want to build and Claude generates the code
- **Real-time Streaming**: Watch as Claude thinks and creates files in real-time via Server-Sent Events (SSE)
- **Conversation History**: Track all your interactions with the AI agent
- **Cost Tracking**: Monitor token usage and costs for each generation
- **Separate Workspaces**: Each project is generated in its own isolated directory
- **Full-Stack Architecture**: React + TypeScript frontend with Node.js + Express backend

## Tech Stack

### Backend
- Node.js + Express + TypeScript
- Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`)
- Supabase (PostgreSQL database with auth)
- Server-Sent Events for real-time streaming

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- React Markdown (message rendering)
- Zustand (state management)

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Anthropic API key ([Get one here](https://console.anthropic.com/))
- Supabase account ([Sign up here](https://supabase.com/))

## Quick Start

### 1. Clone and Install

```bash
# Clone the repository (if not already in the directory)
cd lovable-clone

# Install root dependencies
npm install

# Install backend dependencies
npm install --workspace=backend

# Install frontend dependencies
npm install --workspace=frontend
```

### 2. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Copy and paste the contents of `database/schema.sql`
4. Run the SQL to create all tables and policies

### 3. Configure Environment Variables

#### Backend Configuration

```bash
# Copy the example .env file
cp backend/.env.example backend/.env

# Edit backend/.env and add your keys:
# - ANTHROPIC_API_KEY: Your Anthropic API key
# - SUPABASE_URL: Your Supabase project URL
# - SUPABASE_SERVICE_ROLE_KEY: Your Supabase service role key
```

#### Frontend Configuration

```bash
# Copy the example .env file
cp frontend/.env.example frontend/.env

# Edit frontend/.env if needed (defaults should work for local development)
```

### 4. Run the Application

```bash
# Start both backend and frontend together
npm run dev

# Or run them separately:
npm run dev:backend   # Backend runs on http://localhost:3001
npm run dev:frontend  # Frontend runs on http://localhost:5173
```

### 5. Use the Application

1. Open http://localhost:5173 in your browser
2. Enter a project name (optional)
3. Describe what you want to build in the prompt textarea
4. Click "Generate Code"
5. Watch as Claude generates your project in real-time
6. Generated files are saved in `./workspaces/<project-id>/`

## Project Structure

```
lovable-clone/
├── backend/                    # Backend server
│   ├── src/
│   │   ├── services/
│   │   │   ├── claude-agent.service.ts    # Core Claude SDK integration
│   │   │   └── database.service.ts        # Supabase database operations
│   │   ├── routes/
│   │   │   └── codegen.routes.ts          # API endpoints
│   │   ├── middleware/
│   │   │   └── error-handler.ts           # Error handling
│   │   ├── types/
│   │   │   └── index.ts                   # TypeScript types
│   │   └── server.ts                      # Express server
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                   # Frontend application
│   ├── src/
│   │   ├── components/
│   │   │   ├── PromptInput.tsx            # Prompt input form
│   │   │   ├── StreamingOutput.tsx        # Real-time output display
│   │   │   ├── ConversationHistory.tsx    # Message history
│   │   │   └── CostTracker.tsx            # Usage and cost metrics
│   │   ├── hooks/
│   │   │   └── useCodeGeneration.ts       # Code generation hook
│   │   ├── services/
│   │   │   └── api.service.ts             # API client with SSE
│   │   ├── types/
│   │   │   └── index.ts                   # TypeScript types
│   │   ├── App.tsx                        # Main app component
│   │   ├── main.tsx                       # App entry point
│   │   └── index.css                      # Global styles
│   ├── package.json
│   └── vite.config.ts
│
├── database/
│   └── schema.sql              # Supabase database schema
│
├── workspaces/                 # Generated projects (gitignored)
│   └── .gitkeep
│
├── package.json                # Root workspace config
└── README.md
```

## API Endpoints

### POST `/api/codegen/generate`
Generate code from a prompt (SSE streaming endpoint)

**Request Body:**
```json
{
  "prompt": "Build a todo app with React",
  "userId": "user-uuid",
  "projectName": "My Todo App",
  "context": ["file1.ts", "file2.ts"]
}
```

**Response:** Server-Sent Events stream with messages of type:
- `assistant`: Claude's thinking/response
- `tool_use`: Tool being used (Write, Edit, etc.)
- `tool_result`: Tool execution result
- `result`: Final result with cost and usage
- `error`: Error message

### GET `/api/codegen/conversations/:conversationId`
Get conversation history

### GET `/api/codegen/projects/:projectId`
Get project details and generated files

### GET `/api/codegen/projects?userId=<uuid>`
List all projects for a user

## How It Works

1. **User Input**: User enters a natural language prompt describing what they want to build
2. **Backend Processing**:
   - Backend receives request and creates a workspace directory
   - ClaudeAgentService calls the Claude Agent SDK with the prompt
   - SDK has access to tools: Read, Write, Edit, Glob, Grep, Bash
3. **Real-time Streaming**:
   - Claude's responses stream back via SSE
   - Frontend displays thinking, tool usage, and file operations in real-time
4. **Persistence**:
   - Generated files are saved in workspace directory
   - Conversation history, messages, and metadata saved to Supabase
   - Cost and token usage tracked for each generation

## Development

### Backend Development

```bash
cd backend

# Run with hot reload
npm run dev

# Type check
npm run typecheck

# Build for production
npm run build
```

### Frontend Development

```bash
cd frontend

# Run dev server
npm run dev

# Type check
npm run typecheck

# Build for production
npm run build
```

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `ANTHROPIC_API_KEY` | Your Anthropic API key | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `PORT` | Backend server port | No (default: 3001) |
| `NODE_ENV` | Environment (development/production) | No |
| `FRONTEND_URL` | Frontend URL for CORS | No (default: http://localhost:5173) |
| `WORKSPACES_PATH` | Path to workspaces directory | No (default: ../workspaces) |

### Frontend (`frontend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_URL` | Backend API URL | No (default: http://localhost:3001) |
| `VITE_SUPABASE_URL` | Supabase project URL | Yes (for auth) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key | Yes (for auth) |

## Troubleshooting

### Error: "ANTHROPIC_API_KEY is required"
- Make sure you've created `backend/.env` and added your API key
- Get your API key from https://console.anthropic.com/

### Error: "Supabase configuration is missing"
- Ensure you've added `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `backend/.env`
- Find these in your Supabase project settings

### Frontend can't connect to backend
- Check that backend is running on port 3001
- Verify `VITE_API_URL` in `frontend/.env` matches your backend URL
- Check browser console for CORS errors

### Generated files not appearing
- Check the `workspaces/` directory in the project root
- Verify the backend has write permissions to this directory
- Check backend logs for file write errors

## Cost Estimation

Using Claude Sonnet 4.5:
- Input: ~$3 per million tokens
- Output: ~$15 per million tokens

Average project generation (500 lines of code):
- Approximately 10,000-20,000 tokens
- Cost: $0.15 - $0.30 per generation

## Future Enhancements

- [ ] User authentication with Supabase Auth
- [ ] Project management dashboard
- [ ] Code editing and iterative improvements
- [ ] Download generated projects as ZIP
- [ ] Custom tool creation
- [ ] Template library for common project types
- [ ] Cost limits and budget tracking
- [ ] Multi-user collaboration

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues and questions:
- Open an issue on GitHub
- Check the Claude Agent SDK documentation: https://docs.claude.com/en/docs/agent-sdk/overview

---

Built with Claude Agent SDK by Anthropic
