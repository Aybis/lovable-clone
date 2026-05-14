import { useState, useEffect } from 'react';
import { apiService } from '../services/api.service';

interface FileViewerProps {
  projectId: string | null;
}

interface FileInfo {
  name: string;
  path: string;
  size: number;
  modified: string;
}

export const FileViewer = ({ projectId }: FileViewerProps) => {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load files when projectId changes
  useEffect(() => {
    if (!projectId) {
      setFiles([]);
      setSelectedFile(null);
      setFileContent('');
      return;
    }

    loadFiles();
  }, [projectId]);

  const loadFiles = async () => {
    if (!projectId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await apiService.getProjectFiles(projectId);
      if (response.success) {
        setFiles(response.files || []);
        // Auto-select first file if available
        if (response.files && response.files.length > 0) {
          loadFileContent(response.files[0].path);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  const loadFileContent = async (filePath: string) => {
    if (!projectId) return;

    setSelectedFile(filePath);
    setLoading(true);

    try {
      const response = await apiService.getFileContent(projectId, filePath);
      if (response.success) {
        setFileContent(response.content || '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load file content');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const downloadFile = () => {
    if (!selectedFile || !fileContent) return;

    const blob = new Blob([fileContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.split('/').pop() || 'file.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    if (!fileContent) return;

    navigator.clipboard.writeText(fileContent);
    alert('Copied to clipboard!');
  };

  if (!projectId) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Generated Files</h3>
        <p className="text-gray-500 text-center py-8">
          No project generated yet. Submit a prompt to get started.
        </p>
      </div>
    );
  }

  if (loading && files.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Generated Files</h3>
        <p className="text-gray-500 text-center py-8">Loading files...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card bg-red-50 border border-red-200">
        <h3 className="text-lg font-semibold mb-4">Generated Files</h3>
        <p className="text-red-700">{error}</p>
        <button onClick={loadFiles} className="btn-primary mt-4">
          Retry
        </button>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Generated Files</h3>
        <p className="text-gray-500 text-center py-8">
          No files found in this project.
        </p>
      </div>
    );
  }

  // Check if there's an HTML file to preview
  const hasHtmlFile = files.some((file) =>
    file.name.endsWith('.html') || file.name.endsWith('.htm')
  );
  const indexFile = files.find((file) => file.name === 'index.html');
  const previewUrl = `http://localhost:3001/preview/${projectId}/`;

  const openPreview = () => {
    window.open(previewUrl, '_blank');
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">
          Generated Files ({files.length})
        </h3>
        {hasHtmlFile && (
          <button
            onClick={openPreview}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
            title="View live preview"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            View Live
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* File list */}
        <div className="lg:col-span-1">
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {files.map((file) => (
              <button
                key={file.path}
                onClick={() => loadFileContent(file.path)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  selectedFile === file.path
                    ? 'bg-primary-100 border-2 border-primary-500'
                    : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                }`}
              >
                <div className="font-medium text-sm truncate">{file.name}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {formatFileSize(file.size)}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* File content */}
        <div className="lg:col-span-2">
          {selectedFile ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="font-medium text-sm truncate">{selectedFile}</div>
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="text-sm px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded"
                    title="Copy to clipboard"
                  >
                    📋 Copy
                  </button>
                  <button
                    onClick={downloadFile}
                    className="text-sm px-3 py-1 bg-primary-600 text-white hover:bg-primary-700 rounded"
                    title="Download file"
                  >
                    ⬇️ Download
                  </button>
                </div>
              </div>

              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg max-h-[500px] overflow-auto">
                <pre className="text-xs font-mono whitespace-pre-wrap">
                  {fileContent || 'Loading...'}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-gray-500 text-center py-20">
              Select a file to view its content
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
