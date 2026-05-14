interface CostTrackerProps {
  cost: number;
  tokensUsed: {
    input: number;
    output: number;
  };
}

export const CostTracker = ({ cost, tokensUsed }: CostTrackerProps) => {
  const totalTokens = tokensUsed.input + tokensUsed.output;

  if (totalTokens === 0) {
    return null;
  }

  return (
    <div className="card bg-gradient-to-r from-primary-50 to-blue-50 border border-primary-200">
      <h3 className="text-lg font-semibold mb-4">Usage & Cost</h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-1">Total Cost</div>
          <div className="text-2xl font-bold text-primary-600">
            ${cost.toFixed(4)}
          </div>
        </div>

        <div className="bg-white rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-1">Total Tokens</div>
          <div className="text-2xl font-bold text-gray-900">
            {totalTokens.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-600">Input Tokens:</span>
          <span className="font-semibold">{tokensUsed.input.toLocaleString()}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-600">Output Tokens:</span>
          <span className="font-semibold">{tokensUsed.output.toLocaleString()}</span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-primary-200">
        <p className="text-xs text-gray-600">
          Using Claude Sonnet 4.5 model
        </p>
      </div>
    </div>
  );
};
