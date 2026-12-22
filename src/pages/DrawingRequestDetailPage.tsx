import React from 'react';
import { Download, Eye, FileText, Loader2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import DashboardCard from '../components/DashboardCard';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import useResourceItem from '../hooks/useResourceItem';
import api from '../lib/api';
import type { DataEntity, DrawingRequestFile } from '../types/admin';

export default function DrawingRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { item, loading, error } = useResourceItem('drawing-requests', id);

  return (
    <>
      <PageHeader
        eyebrow="Engineering Queue"
        title={item?.fullName ?? item?.name ?? 'Drawing Request'}
        description="Review a submitted drawing request with status, notes, and uploaded files."
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/drawing-requests', label: 'Drawing Requests' },
          { to: `/drawing-requests/${id}`, label: id ?? 'Request' },
        ]}
        action={
          item ? (
            <Button type="button" onClick={() => navigate(`/drawing-requests/${item.id}/edit`)}>
              Edit status
            </Button>
          ) : null
        }
        meta={item && <StatusBadge tone={statusTone(item.status)}>{item.status}</StatusBadge>}
      />

      <PageContainer>
        {loading && <LoadingSkeleton className="h-80 w-full" />}
        {error && <EmptyState title="Unable to load drawing request" description={error} />}
        {!loading && !error && !item && (
          <EmptyState
            title="Drawing request not found"
            description="The requested drawing request is unavailable."
          />
        )}
        {item && (
          <div className="grid gap-6 xl:grid-cols-3">
            <DashboardCard title="Request details" className="xl:col-span-2">
              <dl className="grid gap-px overflow-hidden rounded-2xl border border-divider bg-divider sm:grid-cols-2">
                <DetailRow label="Full Name" value={item.fullName || item.name || '-'} />
                <DetailRow label="Company" value={item.company || '-'} />
                <DetailRow label="Email" value={item.email || '-'} />
                <DetailRow label="Phone" value={item.phone || '-'} />
                <DetailRow
                  label="Status"
                  value={<StatusBadge tone={statusTone(item.status)}>{item.status}</StatusBadge>}
                />
                <DetailRow label="Created At" value={formatDate(item.createdAt)} />
                <DetailRow label="Updated At" value={formatDate(item.updatedAt)} />
                <DetailRow label="Files" value={String(item.files?.length ?? 0)} />
              </dl>
            </DashboardCard>

            <DashboardCard title="Notes">
              <p className="whitespace-pre-wrap text-sm leading-6 text-charcoal-light">
                {item.notes || 'No notes were submitted with this request.'}
              </p>
            </DashboardCard>

            <DashboardCard
              title="Uploaded files"
              description="Preview image uploads and open attachments from the backend storage."
            >
              {item.files && item.files.length > 0 ? (
                <div className="space-y-4">
                  {item.files.map((file) => (
                    <FileCard
                      key={file.fileId || file.storedName}
                      file={file}
                      requestId={item.id}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-charcoal-light">
                  No uploaded files were attached to this request.
                </p>
              )}
            </DashboardCard>
          </div>
        )}
      </PageContainer>
    </>
  );
}

function FileCard({ file, requestId }: { file: DrawingRequestFile; requestId: string }) {
  const mimeType = file.detectedMimeType || file.mimeType;
  const originalName = file.originalFilename || file.originalName;
  const size = file.fileSize ?? file.size;
  const validationStatus = normalizeValidationStatus(file.validationStatus ?? file.scanStatus);
  const isAvailable = validationStatus === 'Validated';
  const extension = (file.extension || originalName?.split('.').pop() || '').toUpperCase();
  const isImage =
    mimeType?.startsWith('image/') || ['jpg', 'jpeg', 'png'].includes(extension.toLowerCase());
  const isPdf = mimeType === 'application/pdf' || extension === 'PDF';
  const [thumbnailUrl, setThumbnailUrl] = React.useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [actionLoading, setActionLoading] = React.useState(false);
  const [actionError, setActionError] = React.useState('');

  React.useEffect(() => {
    if (!isAvailable || !isImage || !file.fileId) return;
    let objectUrl = '';
    let active = true;
    void api
      .get(`/admin/drawing-requests/${requestId}/files/${file.fileId}/preview`, {
        responseType: 'blob',
      })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setThumbnailUrl(objectUrl);
      })
      .catch(() => {
        if (active) setThumbnailUrl(null);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.fileId, isAvailable, isImage, requestId]);

  const downloadFile = async () => {
    if (!isAvailable || !file.fileId) return;
    setActionLoading(true);
    setActionError('');
    try {
      const response = await api.get(
        `/admin/drawing-requests/${requestId}/files/${file.fileId}/download`,
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = originalName || 'drawing';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setActionError('Unable to download this file.');
    } finally {
      setActionLoading(false);
    }
  };

  const openPreview = async () => {
    if (!isAvailable || !file.fileId) return;
    setActionLoading(true);
    setActionError('');
    try {
      const response = await api.get(
        `/admin/drawing-requests/${requestId}/files/${file.fileId}/preview`,
        { responseType: 'blob' }
      );
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(response.data);
      setPreviewUrl(url);
      setPreviewOpen(true);
    } catch {
      setActionError('Unable to load this file preview.');
    } finally {
      setActionLoading(false);
    }
  };

  React.useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  return (
    <>
      <div className="overflow-hidden rounded-3xl border border-divider bg-surface-raised p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <button
            type="button"
            onClick={() => void openPreview()}
            disabled={!isAvailable}
            className="flex h-32 w-full max-w-[12rem] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-divider bg-surface-subtle text-muted-foreground disabled:cursor-not-allowed"
            aria-label={`Preview ${originalName}`}
          >
            {isImage && thumbnailUrl ? (
              <img src={thumbnailUrl} alt={originalName} className="h-full w-full object-contain" />
            ) : isPdf ? (
              <div className="flex flex-col items-center gap-2">
                <FileText className="h-12 w-12 text-primary" />
                <span className="text-xs font-bold">PDF</span>
              </div>
            ) : (
              <FileText className="h-10 w-10" />
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="truncate text-sm font-semibold text-charcoal">{originalName}</p>
              <p className="mt-1 text-xs text-charcoal-light">
                {formatFileType(mimeType, extension)} · {formatFileSize(size)}
              </p>
              <div className="mt-2">
                <StatusBadge tone={validationStatusTone(validationStatus)}>
                  {formatValidationStatus(validationStatus)}
                </StatusBadge>
              </div>
            </div>
            {actionError && <p className="text-xs text-destructive">{actionError}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void openPreview()}
                disabled={!isAvailable || actionLoading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-divider px-4 py-2 text-sm font-semibold text-charcoal transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                {isPdf ? 'View PDF' : 'View Preview'}
              </button>
              <button
                type="button"
                onClick={() => void downloadFile()}
                disabled={!isAvailable || actionLoading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-charcoal bg-charcoal px-4 py-2 text-sm font-semibold text-white transition hover:bg-charcoal-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Download
              </button>
            </div>
          </div>
        </div>
      </div>

      {previewOpen && previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/70 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-divider bg-surface-raised shadow-card-hover">
            <div className="flex items-center justify-between border-b border-divider px-4 py-3">
              <p className="min-w-0 truncate text-sm font-semibold text-charcoal">{originalName}</p>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-divider"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 bg-surface-subtle">
              {isPdf ? (
                <iframe
                  src={previewUrl}
                  title={`Preview ${originalName}`}
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-4">
                  <img
                    src={previewUrl}
                    alt={originalName}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-surface-raised p-4">
      <dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold text-charcoal">{value}</dd>
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatFileSize(size?: number) {
  if (size === 0 || size === undefined) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let index = 0;
  let value = size;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(1).replace(/\.0$/, '')} ${units[index]}`;
}

function normalizeValidationStatus(value?: string) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ');
  if (normalized === 'validated' || normalized === 'clean') return 'Validated';
  if (normalized === 'rejected') return 'Rejected';
  if (normalized === 'scanning') return 'Scanning';
  if (normalized === 'failed' || normalized === 'validation failed') return 'Failed';
  return 'Pending';
}

function formatValidationStatus(status: string) {
  if (status === 'Validated') return 'Validated';
  if (status === 'Rejected') return 'Rejected';
  if (status === 'Scanning') return 'Scanning';
  if (status === 'Failed') return 'Validation failed';
  return 'Validation pending';
}

function validationStatusTone(status: string): 'blue' | 'green' | 'amber' | 'neutral' {
  if (status === 'Validated') return 'green';
  if (status === 'Rejected' || status === 'Failed') return 'neutral';
  if (status === 'Scanning') return 'amber';
  return 'blue';
}

function formatFileType(mimeType?: string, extension?: string) {
  if (mimeType === 'application/pdf') return 'PDF Document';
  if (mimeType === 'image/jpeg') return 'JPEG Image';
  if (mimeType === 'image/png') return 'PNG Image';
  const normalized = extension?.toUpperCase();
  if (normalized === 'PDF') return 'PDF Document';
  if (normalized === 'PNG') return 'PNG Image';
  if (normalized === 'JPEG' || normalized === 'JPG') return 'JPEG Image';
  return `${normalized || 'Unknown'} file`;
}

function statusTone(status: DataEntity['status']) {
  if (status === 'COMPLETED' || status === 'Resolved' || status === 'Closed') return 'green';
  if (status === 'UNDER_REVIEW' || status === 'QUOTED' || status === 'In Progress') return 'amber';
  if (status === 'REJECTED' || status === 'Draft') return 'neutral';
  return 'blue';
}
