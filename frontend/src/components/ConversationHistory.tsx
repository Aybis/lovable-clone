import { Message } from '../types';
import ReactMarkdown from 'react-markdown';

interface ConversationHistoryProps {
  messages: Message[];
}

export const ConversationHistory = ({ messages }: ConversationHistoryProps) => {
  if (messages.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Conversation History</h3>
        <p className="text-gray-500 text-center py-8">
          No messages yet. Start by submitting a prompt above.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Conversation History</h3>
      <div className="space-y-4 max-h-[600px] overflow-y-auto">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`p-4 rounded-lg ${
              message.role === 'user'
                ? 'bg-primary-50 border border-primary-200'
                : message.role === 'assistant'
                ? 'bg-gray-50 border border-gray-200'
                : 'bg-yellow-50 border border-yellow-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`text-xs font-semibold uppercase ${
                  message.role === 'user'
                    ? 'text-primary-700'
                    : message.role === 'assistant'
                    ? 'text-gray-700'
                    : 'text-yellow-700'
                }`}
              >
                {message.role}
              </span>
              <span className="text-xs text-gray-500">
                {new Date(message.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
