// Simple test script to test Claude Agent SDK directly
import { query } from '@anthropic-ai/claude-agent-sdk';
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';

// Load environment variables from backend
dotenv.config({ path: './backend/.env' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🚀 Testing Claude Agent SDK...\n');
console.log('API Key configured:', !!process.env.ANTHROPIC_API_KEY);

const projectPath = path.join(__dirname, 'workspaces', 'test-tictactoe');

console.log('Project path:', projectPath);
console.log('\n📝 Generating tic-tac-toe game...\n');

const result = query({
  prompt: 'Create a simple tic-tac-toe game in a single HTML file with embedded CSS and JavaScript. The game should allow two players to play, detect wins (rows, columns, diagonals), and show who won. Make it colorful and fun!',
  options: {
    cwd: projectPath,
    model: 'claude-sonnet-4-5-20250929',
    allowedTools: ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash'],
    permissionMode: 'acceptEdits',
    maxTurns: 30,
  },
});

let messageCount = 0;
const toolCalls = [];

for await (const message of result) {
  messageCount++;

  if (message.type === 'assistant') {
    const content = typeof message.content === 'string'
      ? message.content
      : Array.isArray(message.content)
        ? message.content.find(b => b.type === 'text')?.text || ''
        : '';

    if (content) {
      console.log('💬 Claude:', content.substring(0, 100) + (content.length > 100 ? '...' : ''));
    }
  } else if (message.type === 'tool_use') {
    const toolName = message.content?.name;
    const input = message.content?.input;

    if (toolName) {
      toolCalls.push(toolName);
      console.log(`🔧 Tool: ${toolName}`);

      if (toolName === 'Write' && input?.file_path) {
        console.log(`   📄 Creating: ${input.file_path}`);
      } else if (toolName === 'Edit' && input?.file_path) {
        console.log(`   ✏️  Editing: ${input.file_path}`);
      }
    }
  } else if (message.type === 'result') {
    console.log('\n✅ Generation complete!');
    console.log(`💰 Cost: $${message.total_cost_usd?.toFixed(4) || '0.0000'}`);
    console.log(`📊 Input tokens: ${message.usage?.input_tokens || 0}`);
    console.log(`📊 Output tokens: ${message.usage?.output_tokens || 0}`);
    console.log(`📊 Cached tokens: ${message.usage?.cache_read_input_tokens || 0}`);
  }
}

console.log(`\n📈 Total messages: ${messageCount}`);
console.log(`🛠️  Tools used: ${toolCalls.join(', ') || 'none'}`);
console.log('\n✨ Done! Check the workspaces/test-tictactoe directory for generated files.\n');
