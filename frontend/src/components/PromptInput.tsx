import { useState } from 'react';

interface PromptInputProps {
  onSubmit: (prompt: string, projectName?: string) => void;
  isGenerating: boolean;
}

export const PromptInput = ({ onSubmit, isGenerating }: PromptInputProps) => {
  const [prompt, setPrompt] = useState('');
  const [projectName, setProjectName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onSubmit(prompt, projectName || undefined);
    }
  };

  return (
    <div className="card">
      <h2 className="text-2xl font-bold mb-4">Generate Code</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="projectName" className="block text-sm font-medium mb-2">
            Project Name (optional)
          </label>
          <input
            id="projectName"
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="My Awesome Project"
            className="input-field"
            disabled={isGenerating}
          />
        </div>

        <div>
          <label htmlFor="prompt" className="block text-sm font-medium mb-2">
            What do you want to build?
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Build a todo app with React and TypeScript..."
            className="input-field min-h-[150px] resize-y"
            disabled={isGenerating}
            required
          />
        </div>

        <button
          type="submit"
          className="btn-primary w-full"
          disabled={isGenerating || !prompt.trim()}
        >
          {isGenerating ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Generating...
            </span>
          ) : (
            'Generate Code'
          )}
        </button>
      </form>
    </div>
  );
};
