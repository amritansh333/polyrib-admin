export function formatDate(value?: string | null, includeTime = false) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString(
    'en-US',
    includeTime
      ? { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { month: 'short', day: 'numeric', year: 'numeric' }
  );
}

export function formatFileSize(value?: number) {
  if (!value || value < 0) return '0 B';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(value < 10240 ? 1 : 0)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / 1024 / 1024).toFixed(2)} MB`;
  return `${(value / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function statusTone(
  status?: string
): 'new' | 'review' | 'progress' | 'complete' | 'closed' | 'rejected' {
  if (status === 'New') return 'new';
  if (status === 'Completed') return 'complete';
  if (status === 'Rejected' || status === 'Closed') return 'rejected';
  if (status === 'Under Review' || status === 'Technical Review') return 'review';
  return 'progress';
}

export function normalizedFile(file: {
  detectedMimeType?: string;
  mimeType?: string;
  extension?: string;
}) {
  const mime = file.detectedMimeType || file.mimeType || '';
  const extension = (file.extension || '').replace(/^\./, '').toUpperCase();
  return { mime, extension };
}
