# Quick Start Guide

Get your Lovable Clone up and running in 5 minutes!

## Step 1: Get Your API Keys

### Anthropic API Key
1. Go to https://console.anthropic.com/
2. Sign up or log in
3. Navigate to API Keys
4. Create a new API key
5. Copy the key (starts with `sk-ant-api03-`)

### Supabase Setup
1. Go to https://supabase.com/
2. Sign up or log in
3. Create a new project
4. Wait for project to be ready (~2 minutes)
5. Go to Project Settings > API
6. Copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key

## Step 2: Set Up Database

1. In your Supabase project, go to SQL Editor
2. Copy the entire contents of `database/schema.sql`
3. Paste and run in the SQL Editor
4. Verify tables were created (check "Table Editor")

## Step 3: Configure Environment Variables

### Backend Configuration

```bash
# Create backend .env file
cp backend/.env.example backend/.env
```

Edit `backend/.env` and fill in:

```env
ANTHROPIC_API_KEY=sk-ant-api03-YOUR_KEY_HERE
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

### Frontend Configuration

```bash
# Create frontend .env file
cp frontend/.env.example frontend/.env
```

The default values in `frontend/.env.example` should work for local development. If needed, edit:

```env
VITE_API_URL=http://localhost:3001
```

## Step 4: Run the Application

```bash
# From the project root, run both backend and frontend together:
npm run dev
```

This will start:
- Backend server on http://localhost:3001
- Frontend dev server on http://localhost:5173

## Step 5: Test It Out!

1. Open http://localhost:5173 in your browser
2. Enter a project name (optional): "My First App"
3. In the prompt field, try something simple:
   ```
   Create a simple HTML page with a header that says "Hello World"
   and a button that shows an alert when clicked.
   ```
4. Click "Generate Code"
5. Watch the magic happen!
6. Check `workspaces/` folder for your generated files

## Troubleshooting

### Backend won't start

**Error: "ANTHROPIC_API_KEY is required"**
- Make sure `backend/.env` exists and has your API key
- Check that there are no extra spaces or quotes around the key

**Error: "Supabase configuration is missing"**
- Verify you added both `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `backend/.env`
- Make sure you're using the **service_role** key, not the anon key

### Frontend shows errors

**"Failed to fetch" or connection errors**
- Make sure backend is running (check http://localhost:3001/health)
- Verify `VITE_API_URL` in `frontend/.env` is correct

### No files generated

- Check the `workspaces/` directory in project root
- Look at backend terminal for error messages
- Verify backend has write permissions

## What to Try Next

Once you've got it working, try these prompts:

### Simple Web Apps
```
Build a simple todo list app with HTML, CSS, and vanilla JavaScript.
It should allow users to add, remove, and mark items as complete.
```

### React Components
```
Create a React component for a user profile card with
name, avatar, bio, and social media links.
```

### Full Features
```
Build a weather app that shows current weather and 5-day forecast.
Use a clean, modern design with icons.
```

### API Integration
```
Create a simple REST API with Express that has CRUD endpoints
for managing a list of books (title, author, year).
```

## Understanding Costs

Claude Sonnet 4.5 pricing (as of 2024):
- Input: ~$3 per million tokens
- Output: ~$15 per million tokens

Typical generations:
- Simple page: $0.02 - $0.05
- Medium app: $0.10 - $0.30
- Complex project: $0.50 - $2.00

The cost tracker in the UI shows exact usage for each generation.

## Next Steps

- Read the full README.md for architecture details
- Customize the frontend UI to match your style
- Add authentication using Supabase Auth
- Explore the Claude Agent SDK docs: https://docs.claude.com/en/docs/agent-sdk/overview

## Need Help?

- Check the main README.md for detailed documentation
- Review the backend logs in your terminal
- Open the browser console to see frontend errors
- Verify all environment variables are set correctly

---

Happy coding!
