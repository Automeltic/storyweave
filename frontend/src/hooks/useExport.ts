import { useCallback, useState } from 'react';
import { useAuthStore } from '../stores/authStore';

export function useExport() {
  const { token } = useAuthStore();
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const exportProject = useCallback(async (projectId: string, format: string) => {
    setExporting(true);
    setProgress(0);
    setError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}/export?format=${format}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');

      const contentLength = res.headers.get('Content-Length');
      const total = contentLength ? parseInt(contentLength) : 0;
      let loaded = 0;

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response body');

      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;
        if (total) setProgress(Math.round((loaded / total) * 100));
      }

      const blob = new Blob(chunks as BlobPart[]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `story.${format}`;
      a.click();
      URL.revokeObjectURL(url);

      setProgress(100);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Export failed';
      setError(message);
      return false;
    } finally {
      setExporting(false);
    }
  }, [token]);

  return { exportProject, exporting, progress, error };
}
