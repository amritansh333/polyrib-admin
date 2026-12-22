import React from 'react';
import { isValidEntityId, uploadService } from '../services/uploadService';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { EntityImage } from '../types/admin';
import type { ImageEntity } from '../services/uploadService';

type Props = {
  entity: ImageEntity;
  entityId?: string;
  images?: EntityImage[];
  primaryImageId?: string | null;
  onChange?: (gallery: { images: EntityImage[]; primaryImageId: string | null }) => void;
  onPendingFiles?: (files: File[]) => void;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return fallback;
}

export default function EntityImageGallery({
  entity,
  entityId,
  images = [],
  primaryImageId,
  onChange,
  onPendingFiles,
}: Props) {
  const [pendingFiles, setPendingFiles] = React.useState<File[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [progress, setProgress] = React.useState(0);
  const [gallery, setGallery] = React.useState<EntityImage[]>(images);
  const [primaryId, setPrimaryId] = React.useState<string | null>(primaryImageId ?? null);
  const [altDrafts, setAltDrafts] = React.useState<Record<string, string>>({});
  const validEntityId = entityId && isValidEntityId(entityId) ? entityId : undefined;

  React.useEffect(() => {
    setGallery(images);
    setPrimaryId(primaryImageId ?? null);
  }, [images, primaryImageId]);

  const applyResult = React.useCallback(
    (result: { images: EntityImage[]; primaryImageId: string | null }) => {
      setGallery(result.images);
      setPrimaryId(result.primaryImageId);
      onChange?.(result);
    },
    [onChange]
  );

  React.useEffect(() => {
    if (!entityId) return;
    if (!validEntityId) {
      setBusy(false);
      setError('Unable to load images: the entity ID is missing or invalid.');
      return;
    }
    let cancelled = false;
    setError('');
    setBusy(true);
    uploadService
      .getEntityImages(entity, validEntityId)
      .then((result) => {
        if (!cancelled) applyResult(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getErrorMessage(err, 'Unable to load images.'));
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entity, entityId, validEntityId, applyResult]);

  React.useEffect(() => {
    setAltDrafts(Object.fromEntries(gallery.map((image) => [image.id, image.alt || ''])));
  }, [gallery]);

  const upload = async (files: File[]) => {
    if (!files.length) return;
    if (!entityId) {
      setPendingFiles(files);
      onPendingFiles?.(files);
      return;
    }
    if (!isValidEntityId(entityId)) {
      setError('Unable to upload images: the entity ID is missing or invalid.');
      return;
    }
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      applyResult(
        await uploadService.uploadEntityImages(entity, entityId, files, {
          onUploadProgress: setProgress,
        })
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to upload images.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (imageId: string) => {
    if (!entityId || !isValidEntityId(entityId)) return;
    if (!window.confirm('Delete this image?')) return;
    setBusy(true);
    setError('');
    try {
      applyResult(await uploadService.deleteEntityImage(entity, entityId, imageId));
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to delete image.'));
    } finally {
      setBusy(false);
    }
  };

  const setPrimary = async (imageId: string) => {
    if (!entityId || !isValidEntityId(entityId)) return;
    setBusy(true);
    setError('');
    try {
      applyResult(await uploadService.setEntityPrimaryImage(entity, entityId, imageId));
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to set primary image.'));
    } finally {
      setBusy(false);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= gallery.length || !entityId || !isValidEntityId(entityId)) return;
    const reordered = [...gallery];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusy(true);
    setError('');
    try {
      applyResult(
        await uploadService.reorderEntityImages(
          entity,
          entityId,
          reordered.map((image) => image.id)
        )
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to reorder images.'));
    } finally {
      setBusy(false);
    }
  };

  const updateAlt = async (imageId: string) => {
    if (!entityId || !isValidEntityId(entityId)) return;
    setBusy(true);
    setError('');
    try {
      applyResult(
        await uploadService.updateEntityImageAlt(
          entity,
          entityId,
          imageId,
          altDrafts[imageId] || ''
        )
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to update alt text.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary">
          Upload images
          <input
            className="hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple
            disabled={busy}
            onChange={(event) => void upload(Array.from(event.target.files || []))}
          />
        </label>
        {busy && <span className="text-xs text-muted-foreground">Working...</span>}
        {busy && progress > 0 && <span className="text-xs text-muted-foreground">{progress}%</span>}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {gallery.length === 0 && pendingFiles.length === 0 && (
        <p className="text-sm text-muted-foreground">No images uploaded.</p>
      )}

      {pendingFiles.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pendingFiles.map((file) => (
            <div
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="overflow-hidden rounded-3xl border border-border bg-white p-2"
            >
              <img
                src={URL.createObjectURL(file)}
                alt={file.name}
                className="h-32 w-full rounded-2xl object-contain"
              />
              <p className="mt-2 truncate text-xs font-semibold">{file.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          ))}
        </div>
      )}

      {gallery.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {gallery.map((image, index) => (
            <div key={image.id} className="overflow-hidden rounded-3xl border border-border bg-white p-2">
              <img
                src={resolveAdminAssetUrl(image.url)}
                alt={image.filename}
                className="h-32 w-full rounded-2xl object-contain"
                loading="lazy"
              />
              <p className="mt-2 truncate text-xs font-semibold" title={image.filename}>
                {image.filename}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {image.format?.toUpperCase() || 'IMAGE'} · {image.width || 0}x{image.height || 0}
              </p>
              <label className="mt-2 block text-[11px] font-semibold text-muted-foreground">
                Alt text
                <input
                  type="text"
                  value={altDrafts[image.id] || ''}
                  disabled={busy}
                  maxLength={500}
                  onChange={(event) =>
                    setAltDrafts((current) => ({ ...current, [image.id]: event.target.value }))
                  }
                  onBlur={() => void updateAlt(image.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void updateAlt(image.id);
                    }
                  }}
                  className="mt-1 w-full rounded-2xl border border-divider px-2 py-1 text-xs"
                />
              </label>
              <div className="mt-2 flex flex-wrap gap-1">
                <button
                  type="button"
                  disabled={busy || index === 0}
                  onClick={() => void move(index, -1)}
                  className="rounded-2xl border px-2 py-1 text-xs"
                >
                  Left
                </button>
                <button
                  type="button"
                  disabled={busy || index === gallery.length - 1}
                  onClick={() => void move(index, 1)}
                  className="rounded-2xl border px-2 py-1 text-xs"
                >
                  Right
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void setPrimary(image.id)}
                  className={`rounded-2xl border px-2 py-1 text-xs ${primaryId === image.id ? 'border-primary bg-primary/10 text-primary' : ''}`}
                >
                  {primaryId === image.id ? 'Primary' : 'Set primary'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void remove(image.id)}
                  className="rounded-2xl border border-red-300 px-2 py-1 text-xs text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
