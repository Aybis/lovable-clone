import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';

interface StreamingOutputProps {
  currentMessage: string;
  isGenerating: boolean;
}

export const StreamingOutput = ({ currentMessage, isGenerating }: StreamingOutputProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new content arrives
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [currentMessage]);

  if (!isGenerating && !currentMessage) {
    return null;
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Claude is working...</h3>
        {isGenerating && (
          <div className="flex items-center gap-2 text-primary-600">
            <div className="w-2 h-2 bg-primary-600 rounded-full animate-pulse" />
            <span className="text-sm">Generating</span>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        className="bg-gray-50 rounded-lg p-4 max-h-[400px] overflow-y-auto"
      >
        <div className="prose prose-sm max-w-none">
          <ReactMarkdown>{currentMessage || 'Thinking...'}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
};
