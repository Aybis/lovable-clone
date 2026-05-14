import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import codegenRoutes from './routes/codegen.routes';
import { errorHandler } from './middleware/error-handler';

// Load environment variables
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/codegen', codegenRoutes);

// Preview route - simplified URL for serving generated projects
app.get('/preview/:projectId/*', (req, res) => {
  const { projectId } = req.params;
  const requestedPath = req.params[0] || 'index.html';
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

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 API documentation: http://localhost:${PORT}/api`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
});

export default app;
