import React from 'react';
import { Download, Eye, FileText, ImageIcon, Loader2, X } from 'lucide-react';
import api from '../../../lib/api';
import type { DrawingRequest, DrawingRequestFile } from '../drawingRequestTypes';
import { formatDate, formatFileSize, normalizedFile } from '../drawingRequestUtils';

type Props = {
  request: DrawingRequest;
  file: DrawingRequestFile;
};

export default function DrawingRequestFilePreview({ request, file }: Props) {
  const requestId = String(request._id || request.id || '');
  const fileId = file.fileId;
  const { mime, extension } = normalizedFile(file);
  const name = file.originalFilename || file.originalName || 'Attachment';
  const size = file.fileSize ?? file.size ?? 0;
  const validation = file.validationStatus || 'Pending';
  const available = validation === 'Validated' || validation === 'Clean';
  const isImage = mime.startsWith('image/') || ['JPG', 'JPEG', 'PNG'].includes(extension);
  const isPdf = mime === 'application/pdf' || extension === 'PDF';
  const previewSupported = isImage || isPdf;
  const [previewObjectUrl, setPreviewObjectUrl] = React.useState('');
  const [modalUrl, setModalUrl] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!available || !isImage || !fileId) return;
    let url = '';
    let active = true;
    void api
      .get(`/admin/drawing-requests/${requestId}/files/${fileId}/preview`, { responseType: 'blob' })
      .then((response) => {
        if (!active) return;
        url = URL.createObjectURL(response.data);
        setPreviewObjectUrl(url);
      })
      .catch(() => active && setPreviewObjectUrl(''));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [available, fileId, isImage, requestId]);

  React.useEffect(
    () => () => {
      if (modalUrl) URL.revokeObjectURL(modalUrl);
    },
    [modalUrl]
  );

  const openPreview = async () => {
    if (!available || !fileId) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.get(
        `/admin/drawing-requests/${requestId}/files/${fileId}/preview`,
        { responseType: 'blob' }
      );
      if (modalUrl) URL.revokeObjectURL(modalUrl);
      setModalUrl(URL.createObjectURL(response.data));
      setOpen(true);
    } catch {
      setError('Unable to load this file preview.');
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    if (!available || !fileId) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.get(
        `/admin/drawing-requests/${requestId}/files/${fileId}/download`,
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Unable to download this file.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <article className="dr-file-card">
        <button
          type="button"
          className="dr-file-preview"
          onClick={() => void openPreview()}
          disabled={!available || loading || !previewSupported}
          aria-label={`Preview ${name}`}
        >
          {isImage && previewObjectUrl ? (
            <img src={previewObjectUrl} alt={name} />
          ) : (
            <div className="dr-file-fallback">
              {isImage ? <ImageIcon /> : <FileText />}
              <strong>{extension || 'FILE'}</strong>
            </div>
          )}
        </button>
        <div className="dr-file-content">
          <h3 title={name}>{name}</h3>
          <div className="dr-file-meta">
            <span>{extension || 'Unknown'} extension</span>
            <span>{mime || 'application/octet-stream'}</span>
            <span>{formatFileSize(size)}</span>
            <span>Uploaded {formatDate(file.uploadedAt, true)}</span>
          </div>
          <div className="dr-file-badges">
            <span className={`dr-validation dr-validation-${available ? 'ok' : 'wait'}`}>
              {available ? 'Validated' : validation}
            </span>
            <span>
              {file.storageProvider || 'cloudinary'} / {file.resourceType || 'raw'}
            </span>
          </div>
          {error && <p className="dr-inline-error">{error}</p>}
          <div className="dr-file-actions">
            <button
              type="button"
              onClick={() => void openPreview()}
              disabled={!available || loading || !previewSupported}
            >
              {loading ? <Loader2 className="dr-spin" /> : <Eye />} Preview
            </button>
            <button type="button" onClick={() => void download()} disabled={!available || loading}>
              <Download /> Download
            </button>
          </div>
        </div>
      </article>
      {open && modalUrl && (
        <div className="dr-modal-backdrop" role="dialog" aria-modal="true">
          <div className="dr-preview-modal">
            <header>
              <strong title={name}>{name}</strong>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close preview">
                <X />
              </button>
            </header>
            <div className="dr-preview-body">
              {isPdf ? (
                <iframe src={modalUrl} title={`Preview ${name}`} />
              ) : (
                <img src={modalUrl} alt={name} />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
