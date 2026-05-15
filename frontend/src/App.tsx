import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import { useCodeGeneration } from './hooks/useCodeGeneration';
import { PromptInput } from './components/PromptInput';
import { StreamingOutput } from './components/StreamingOutput';
import { ConversationHistory } from './components/ConversationHistory';
import { CostTracker } from './components/CostTracker';
import { FileViewer } from './components/FileViewer';
import { LogOut } from 'lucide-react';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 bg-primary-200 rounded-full mb-4"></div>
          <div className="h-4 w-24 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  return <>{children}</>;
}

function MainApp() {
  const { signOut, user } = useAuth();
  const {
    isGenerating,
    currentMessage,
    messages,
    cost,
    tokensUsed,
    error,
    projectId,
    generateCode,
    reset,
  } = useCodeGeneration();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-primary-600">
                Maya - Mecha
              </h1>
              <p className="text-sm text-gray-600">
                Powered by Claude Agent SDK
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 hidden sm:block">
                {user?.email}
              </span>
              <button 
                onClick={signOut}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 transition-colors"
              >
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Input and Streaming Output */}
          <div className="lg:col-span-2 space-y-6">
            <PromptInput onSubmit={generateCode} isGenerating={isGenerating} />

            {error && (
              <div className="card bg-red-50 border border-red-200">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <h3 className="font-semibold text-red-900">Error</h3>
                    <p className="text-red-700 mt-1">{error}</p>
                  </div>
                </div>
              </div>
            )}

            <StreamingOutput
              currentMessage={currentMessage}
              isGenerating={isGenerating}
            />

            <ConversationHistory messages={messages} />

            <FileViewer projectId={projectId} />
          </div>

          {/* Right Column - Cost Tracker */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-6">
              <CostTracker cost={cost} tokensUsed={tokensUsed} />

              {messages.length > 0 && (
                <button onClick={reset} className="btn-secondary w-full">
                  Reset Conversation
                </button>
              )}

              {/* Info Card */}
              <div className="card bg-blue-50 border border-blue-200">
                <h3 className="text-lg font-semibold mb-2 text-blue-900">
                  How it works
                </h3>
                <ul className="space-y-2 text-sm text-blue-800">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Describe what you want to build in natural language</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>
                      Claude Agent SDK generates code files in real-time
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>
                      Files are saved in a separate workspace directory
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Track costs and token usage in real-time</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-600">
            Built with Claude Agent SDK • View generated projects in{' '}
            <code className="bg-gray-100 px-2 py-1 rounded text-xs">
              ./workspaces
            </code>
          </p>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route 
        path="/*" 
        element={
          <ProtectedRoute>
            <MainApp />
          </ProtectedRoute>
        } 
      />
    </Routes>
  );
}

export default App;
