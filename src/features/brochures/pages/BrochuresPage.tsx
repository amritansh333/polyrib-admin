import React from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleOff,
  Copy,
  Eye,
  FileText,
  FolderKanban,
  ImageOff,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { brochureApi } from '../services/brochureApi';
import type { Brochure, BrochureReplacementHistory } from '../types/brochure';
import '../brochures.css';

const formatBytes = (bytes?: number) => {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '0 KB';
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(value < 10240 ? 1 : 0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
};

const formatDateOnly = (value?: string | null) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      }).format(date);
};

const textValue = (value?: string | null, fallback = 'Not recorded') =>
  typeof value === 'string' && value.trim() ? value : fallback;

function PreviewImage({
  brochure,
  large = false,
  onOpen,
}: {
  brochure: Brochure;
  large?: boolean;
  onOpen?: () => void;
}) {
  const [failed, setFailed] = React.useState(false);
  const url = brochure.previewUrl?.trim();

  const content =
    url && !failed ? (
      <img
        src={url}
        alt={`${textValue(brochure.name, 'Brochure')} preview`}
        onError={() => setFailed(true)}
      />
    ) : (
      <div className="br-preview-fallback" role="img" aria-label="PDF preview unavailable">
        <FileText />
        <span>PDF</span>
      </div>
    );

  if (onOpen) {
    return (
      <button type="button" className={large ? 'br-preview-large' : 'br-preview-thumb'} onClick={onOpen}>
        {content}
      </button>
    );
  }
  return <div className={large ? 'br-preview-large' : 'br-preview-thumb'}>{content}</div>;
}

export default function BrochuresPage() {
  const [items, setItems] = React.useState<Brochure[]>([]);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [formatFilter, setFormatFilter] = React.useState('all');
  const [providerFilter, setProviderFilter] = React.useState('all');
  const [deliveryFilter, setDeliveryFilter] = React.useState('all');
  const [sort, setSort] = React.useState('updatedAt');
  const [order, setOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [working, setWorking] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');

  const [name, setName] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = React.useState(0);

  const [selected, setSelected] = React.useState<Brochure | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editSlug, setEditSlug] = React.useState('');
  const [editDescription, setEditDescription] = React.useState('');
  const [replaceFile, setReplaceFile] = React.useState<File | null>(null);
  const [replaceProgress, setReplaceProgress] = React.useState(0);
  const [preview, setPreview] = React.useState<Brochure | null>(null);
  const [previewFailed, setPreviewFailed] = React.useState(false);
  const [confirm, setConfirm] = React.useState<
    | { kind: 'status'; brochure: Brochure }
    | { kind: 'delete'; brochure: Brochure }
    | null
  >(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await brochureApi.list({
        search,
        ...(statusFilter === 'all' ? {} : { active: statusFilter === 'active' }),
        ...(formatFilter === 'all' ? {} : { format: formatFilter }),
        ...(providerFilter === 'all' ? {} : { provider: providerFilter }),
        ...(deliveryFilter === 'all' ? {} : { deliveryType: deliveryFilter }),
        sort,
        order,
        page,
        limit: 50,
      });
      setItems(response.items);
      setTotal(response.meta.total);
      setPages(response.meta.pages);
      setError('');
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to load brochures.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, formatFilter, providerFilter, deliveryFilter, sort, order, page]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const activeCount = items.filter((item) => item.isActive).length;
  const inactiveCount = items.filter((item) => !item.isActive).length;
  const associatedCount = items.reduce(
    (sum, item) => sum + (Number(item.associatedProductCount) || 0),
    0,
  );

  const create = async () => {
    if (!name.trim() || !selectedFile) {
      setError('Brochure name and PDF file are required.');
      return;
    }
    setWorking(true);
    setError('');
    setNotice('');
    setUploadProgress(0);
    try {
      await brochureApi.create(name.trim(), slug, description.trim(), selectedFile, setUploadProgress);
      setName('');
      setSlug('');
      setDescription('');
      setSelectedFile(null);
      setUploadProgress(100);
      setNotice('Brochure uploaded successfully.');
      await load();
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to create brochure.');
    } finally {
      setWorking(false);
    }
  };

  const openDetails = async (item: Brochure) => {
    setError('');
    setNotice('');
    try {
      const detail = await brochureApi.get(item.id);
      setSelected(detail);
      setEditName(detail.name || '');
      setEditSlug(detail.slug || '');
      setEditDescription(detail.description || '');
      setReplaceFile(null);
      setReplaceProgress(0);
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to load brochure details.');
    }
  };

  const saveDetails = async () => {
    if (!selected) return;
    if (!editName.trim() || !editSlug.trim()) {
      setError('Brochure name and slug are required.');
      return;
    }
    setWorking(true);
    setError('');
    try {
      const updated = await brochureApi.update(selected.id, {
        name: editName.trim(),
        slug: editSlug.trim(),
        description: editDescription.trim(),
      });
      setSelected(updated);
      setNotice('Brochure details updated.');
      await load();
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to update brochure.');
    } finally {
      setWorking(false);
    }
  };

  const replace = async () => {
    if (!selected || !replaceFile) {
      setError('Select a replacement PDF first.');
      return;
    }
    setWorking(true);
    setError('');
    setNotice('');
    setReplaceProgress(0);
    try {
      const updated = await brochureApi.replace(selected.id, replaceFile, setReplaceProgress);
      setSelected(updated);
      setReplaceFile(null);
      setReplaceProgress(100);
      setNotice('PDF replaced successfully. Replacement history updated.');
      await openDetails({ ...selected });
      await load();
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to replace brochure.');
    } finally {
      setWorking(false);
    }
  };

  const setStatus = async (item: Brochure) => {
    setWorking(true);
    setError('');
    try {
      await brochureApi.setStatus(item.id, !item.isActive);
      setNotice(item.isActive ? 'Brochure deactivated.' : 'Brochure activated.');
      setConfirm(null);
      await load();
      if (selected?.id === item.id) await openDetails(item);
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to update brochure status.');
    } finally {
      setWorking(false);
    }
  };

  const remove = async (item: Brochure) => {
    setWorking(true);
    setError('');
    try {
      await brochureApi.remove(item.id);
      setNotice('Brochure deleted.');
      setConfirm(null);
      setSelected(null);
      await load();
    } catch (err: any) {
      setError(err?.details?.message || err?.message || 'Unable to delete brochure.');
    } finally {
      setWorking(false);
    }
  };

  const copyText = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Copied to clipboard.');
    } catch {
      setError('Could not copy the value.');
    }
  };

  return (
    <main className="br-page">
      <header className="br-header">
        <div>
          <span className="br-eyebrow">Catalog</span>
          <h1>Brochures</h1>
          <p>Central brochure library for catalogue files, previews, and product associations.</p>
        </div>
      </header>

      <section className="br-stat-grid" aria-label="Brochure summary">
        <article className="br-stat br-stat-blue">
          <div className="br-stat-icon"><Archive /></div>
          <div><strong>{total}</strong><span>Total brochures</span></div>
        </article>
        <article className="br-stat br-stat-green">
          <div className="br-stat-icon"><CheckCircle2 /></div>
          <div><strong>{activeCount}</strong><span>Active on this page</span></div>
        </article>
        <article className="br-stat br-stat-slate">
          <div className="br-stat-icon"><CircleOff /></div>
          <div><strong>{inactiveCount}</strong><span>Inactive on this page</span></div>
        </article>
        <article className="br-stat br-stat-amber">
          <div className="br-stat-icon"><FolderKanban /></div>
          <div><strong>{associatedCount}</strong><span>Associated products on this page</span></div>
        </article>
      </section>

      {notice && (
        <div className="br-feedback br-feedback-success" role="status">
          <CheckCircle2 /><span>{notice}</span><button type="button" onClick={() => setNotice('')}><X /></button>
        </div>
      )}
      {error && (
        <div className="br-feedback br-feedback-error" role="alert">
          <CircleOff /><span>{error}</span><button type="button" onClick={() => setError('')}><X /></button>
        </div>
      )}

      <section className="br-card br-create">
        <header className="br-card-header">
          <div>
            <h2>Create Brochure</h2>
            <p>Add a PDF to the central authenticated brochure library.</p>
          </div>
        </header>
        <div className="br-create-grid">
          <label className="br-field">
            <span>Brochure name <b>*</b></span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. MASS" />
          </label>
          <label className="br-field">
            <span>Slug <em>optional</em></span>
            <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from name" />
          </label>
          <label className="br-field br-field-description">
            <span>Description</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Short catalogue description" />
          </label>
          <label className="br-file-picker">
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
            />
            <div className="br-file-picker-icon"><Upload /></div>
            <div>
              <strong>{selectedFile ? selectedFile.name : 'Choose PDF brochure'}</strong>
              <span>{selectedFile ? formatBytes(selectedFile.size) : 'PDF only, maximum 25 MB'}</span>
            </div>
          </label>
          <div className="br-upload-action">
            {working && uploadProgress > 0 && (
              <div className="br-progress" aria-label={`Upload progress ${uploadProgress}%`}>
                <div style={{ width: `${uploadProgress}%` }} />
                <span>{uploadProgress}%</span>
              </div>
            )}
            <button
              type="button"
              className="br-primary-button"
              onClick={() => void create()}
              disabled={working || !name.trim() || !selectedFile}
            >
              <Upload /> Upload brochure
            </button>
          </div>
        </div>
      </section>

      <section className="br-card br-library">
        <header className="br-card-header br-library-header">
          <div>
            <h2>Brochure Library</h2>
            <p>{total} {total === 1 ? 'brochure' : 'brochures'} in the catalogue</p>
          </div>
        </header>

        <div className="br-toolbar">
          <label className="br-search">
            <Search />
            <input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search name, slug, filename, or description"
            />
          </label>
          <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Status">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select value={`${sort}:${order}`} onChange={(event) => {
            const [nextSort, nextOrder] = event.target.value.split(':');
            setSort(nextSort);
            setOrder(nextOrder === 'asc' ? 'asc' : 'desc');
            setPage(1);
          }} aria-label="Sort brochures">
            <option value="updatedAt:desc">Recently updated</option>
            <option value="updatedAt:asc">Oldest updated</option>
            <option value="createdAt:desc">Newest created</option>
            <option value="createdAt:asc">Oldest created</option>
            <option value="name:asc">Name A-Z</option>
            <option value="name:desc">Name Z-A</option>
            <option value="bytes:desc">Largest file</option>
            <option value="bytes:asc">Smallest file</option>
          </select>
        </div>

        {loading ? (
          <div className="br-loading"><div /><div /><div /></div>
        ) : items.length === 0 ? (
          <div className="br-empty"><FileText /><strong>No brochures found</strong><p>Try changing the search or filters.</p></div>
        ) : (
          <div className="br-table-shell">
            <div className="br-scroll-hint">Scroll horizontally to view all columns</div>
            <div className="br-table-wrap">
              <table className="br-table">
                <thead>
                  <tr>
                    <th>Brochure</th>
                    <th>File size</th>
                    <th>Products</th>
                    <th>Uploaded</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="br-brochure-cell">
                          <PreviewImage brochure={item} onOpen={() => { setPreviewFailed(false); setPreview(item); }} />
                          <button type="button" className="br-brochure-name" onClick={() => void openDetails(item)}>
                            <strong>{textValue(item.name, 'Unnamed brochure')}</strong>
                            <span>{textValue(item.slug, 'No slug')}</span>
                          </button>
                        </div>
                      </td>
                      <td>{formatBytes(item.bytes)}</td>
                      <td><button type="button" className="br-product-count" onClick={() => void openDetails(item)}>{Number(item.associatedProductCount) || 0}</button></td>
                      <td><time>{formatDateOnly(item.uploadedAt)}</time></td>
                      <td><span className={item.isActive ? 'br-status br-status-active' : 'br-status br-status-inactive'}>{item.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td><time>{formatDateOnly(item.updatedAt)}</time></td>
                      <td>
                        <div className="br-row-actions">
                          <button type="button" title="View details" onClick={() => void openDetails(item)}><Eye /></button>
                          <button type="button" title="Edit brochure" onClick={() => void openDetails(item)}><Pencil /></button>
                          <button
                            type="button"
                            title={item.isActive ? 'Deactivate brochure' : 'Activate brochure'}
                            onClick={() => setConfirm({ kind: 'status', brochure: item })}
                          ><RefreshCw /></button>
                          <button
                            type="button"
                            title="Delete brochure"
                            className="br-delete-action"
                            disabled={(item.associatedProductCount ?? 0) > 0}
                            onClick={() => setConfirm({ kind: 'delete', brochure: item })}
                          ><Trash2 /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <footer className="br-pagination">
          <span>Page {page} of {Math.max(pages, 1)}</span>
          <div>
            <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft /></button>
            <button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}><ChevronRight /></button>
          </div>
        </footer>
      </section>

      {selected && (
        <div className="br-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}>
          <section className="br-details-modal" role="dialog" aria-modal="true" aria-label={`${selected.name} details`}>
            <header className="br-modal-header">
              <div>
                <span className="br-eyebrow">Brochure details</span>
                <h2>{textValue(selected.name)}</h2>
                <p>{textValue(selected.slug)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close details"><X /></button>
            </header>
            <div className="br-modal-body">
              <div className="br-details-layout">
                <aside className="br-details-preview">
                  <PreviewImage brochure={selected} large />
                  {selected.previewUrl ? (
                    <button type="button" className="br-outline-button" onClick={() => { setPreviewFailed(false); setPreview(selected); }}><Eye /> Open preview</button>
                  ) : null}
                </aside>
                <div className="br-details-content">
                  <section className="br-detail-section">
                    <h3>Basic information</h3>
                    <div className="br-detail-fields">
                      <label><span>Name</span><input value={editName} onChange={(event) => setEditName(event.target.value)} /></label>
                      <label><span>Slug</span><input value={editSlug} onChange={(event) => setEditSlug(event.target.value)} /></label>
                      <label className="br-field-wide"><span>Description</span><textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} /></label>
                      <dl><div><dt>MongoDB ID</dt><dd>{textValue(selected.id || selected._id)}</dd></div></dl>
                      <dl><div><dt>Original filename</dt><dd>{textValue(selected.originalFilename)}</dd></div></dl>
                      <dl><div><dt>Format</dt><dd>{textValue(selected.format, 'pdf').toUpperCase()}</dd></div></dl>
                      <dl><div><dt>File size</dt><dd>{formatBytes(selected.bytes)}</dd></div></dl>
                    </div>
                    <button type="button" className="br-primary-button br-save-button" onClick={() => void saveDetails()} disabled={working || !editName.trim() || !editSlug.trim()}><Pencil /> Save details</button>
                  </section>

                  <section className="br-detail-section">
                    <h3>Storage and delivery</h3>
                    <dl className="br-info-grid">
                      <div><dt>Provider</dt><dd>{textValue(selected.provider)}</dd></div>
                      <div><dt>Resource type</dt><dd>{textValue(selected.resourceType)}</dd></div>
                      <div><dt>Delivery type</dt><dd>{textValue(selected.deliveryType)}</dd></div>
                      <div className="br-info-wide"><dt>Public ID</dt><dd><code>{textValue(selected.publicId)}</code></dd></div>
                      <div className="br-info-wide"><dt>Preview public ID</dt><dd><code>{textValue(selected.previewPublicId)}</code></dd></div>
                    </dl>
                  </section>

                  <section className="br-detail-section">
                    <h3>File integrity</h3>
                    <dl className="br-info-grid">
                      <div><dt>SHA-256</dt><dd className="br-copy-value"><code>{textValue(selected.sha256, 'Not recorded')}</code><button type="button" onClick={() => void copyText(selected.sha256 || '')} title="Copy checksum"><Copy /></button></dd></div>
                      <div><dt>Format</dt><dd>{textValue(selected.format, 'pdf').toUpperCase()}</dd></div>
                      <div><dt>File size</dt><dd>{formatBytes(selected.bytes)}</dd></div>
                    </dl>
                  </section>

                  <section className="br-detail-section">
                    <h3>Timeline and metadata</h3>
                    <dl className="br-info-grid">
                      <div><dt>Uploaded at</dt><dd>{formatDate(selected.uploadedAt)}</dd></div>
                      <div><dt>Created at</dt><dd>{formatDate(selected.createdAt)}</dd></div>
                      <div><dt>Updated at</dt><dd>{formatDate(selected.updatedAt)}</dd></div>
                      <div><dt>__v</dt><dd>{typeof selected.__v === 'number' ? selected.__v : 'Not recorded'}</dd></div>
                    </dl>
                  </section>

                  <section className="br-detail-section">
                    <h3>Associated products <span>{selected.associatedProductCount ?? selected.products?.length ?? 0}</span></h3>
                    {selected.products?.length ? (
                      <div className="br-product-list">
                        {selected.products.map((product) => (
                          <div key={product._id}><strong>{textValue(product.name, 'Unnamed product')}</strong><span>{textValue(product.slug)}</span></div>
                        ))}
                      </div>
                    ) : <div className="br-section-empty">No products are assigned.</div>}
                  </section>

                  <section className="br-detail-section">
                    <h3>Replace PDF</h3>
                    <div className="br-replace-current">
                      <div><span>Current file</span><strong>{textValue(selected.originalFilename)}</strong></div>
                      <div><span>Size</span><strong>{formatBytes(selected.bytes)}</strong></div>
                    </div>
                    <label className="br-replace-picker">
                      <input type="file" accept="application/pdf,.pdf" onChange={(event) => setReplaceFile(event.target.files?.[0] || null)} />
                      <Upload />
                      <div><strong>{replaceFile ? replaceFile.name : 'Choose replacement PDF'}</strong><span>{replaceFile ? formatBytes(replaceFile.size) : 'Maximum 25 MB'}</span></div>
                    </label>
                    {working && replaceProgress > 0 && (
                      <div className="br-progress"><div style={{ width: `${replaceProgress}%` }} /><span>{replaceProgress}%</span></div>
                    )}
                    <button type="button" className="br-primary-button br-save-button" onClick={() => void replace()} disabled={working || !replaceFile}><RefreshCw /> Replace PDF</button>
                  </section>

                  <section className="br-detail-section">
                    <h3>Replacement history <span>{selected.replacementHistory?.length ?? 0}</span></h3>
                    {selected.replacementHistory?.length ? (
                      <div className="br-history">
                        {[...selected.replacementHistory].reverse().map((entry: BrochureReplacementHistory, index) => (
                          <article key={`${entry.replacedAt || index}-${index}`}>
                            <div className="br-history-dot" />
                            <div>
                              <strong>{textValue(entry.originalFilename, 'Previous brochure file')}</strong>
                              <dl>
                                <div><dt>Previous public ID</dt><dd><code>{textValue(entry.publicId)}</code></dd></div>
                                <div><dt>Replaced at</dt><dd>{formatDate(entry.replacedAt)}</dd></div>
                                <div><dt>File size</dt><dd>{formatBytes(entry.bytes)}</dd></div>
                                <div><dt>SHA-256</dt><dd><code>{textValue(entry.sha256, 'Not recorded')}</code></dd></div>
                                <div><dt>Replaced by</dt><dd>{textValue(entry.replacedBy, 'Not recorded')}</dd></div>
                              </dl>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : <div className="br-section-empty">No replacement history available.</div>}
                  </section>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {preview && (
        <div className="br-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreview(null);
        }}>
          <section className="br-preview-modal" role="dialog" aria-modal="true" aria-label="Brochure preview">
            <header><strong>{textValue(preview.name)}</strong><button type="button" onClick={() => setPreview(null)} aria-label="Close preview"><X /></button></header>
            <div className="br-preview-modal-body">
              {preview.previewUrl && !previewFailed ? (
                <img
                  src={preview.previewUrl}
                  alt={`${preview.name} preview`}
                  onError={() => setPreviewFailed(true)}
                />
              ) : (
                <div className="br-preview-fallback"><ImageOff /><span>Preview unavailable</span></div>
              )}
            </div>
          </section>
        </div>
      )}

      {confirm && (
        <div className="br-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setConfirm(null);
        }}>
          <section className="br-confirm-modal" role="dialog" aria-modal="true">
            <header>
              <h2>{confirm.kind === 'delete' ? 'Delete brochure?' : confirm.brochure.isActive ? 'Deactivate brochure?' : 'Activate brochure?'}</h2>
              <button type="button" onClick={() => setConfirm(null)} aria-label="Close confirmation"><X /></button>
            </header>
            <div>
              <strong>{confirm.brochure.name}</strong>
              {confirm.kind === 'delete' ? (
                <p>This removes the brochure and its preview, but only if no products are associated.</p>
              ) : (
                <p>The brochure will become {confirm.brochure.isActive ? 'inactive' : 'active'} in the catalogue.</p>
              )}
            </div>
            <footer>
              <button type="button" className="br-outline-button" onClick={() => setConfirm(null)} disabled={working}>Cancel</button>
              {confirm.kind === 'delete' ? (
                <button type="button" className="br-danger-button" onClick={() => void remove(confirm.brochure)} disabled={working || (confirm.brochure.associatedProductCount ?? 0) > 0}><Trash2 /> Delete</button>
              ) : (
                <button type="button" className="br-primary-button" onClick={() => void setStatus(confirm.brochure)} disabled={working}><CheckCircle2 /> {confirm.brochure.isActive ? 'Deactivate' : 'Activate'}</button>
              )}
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
