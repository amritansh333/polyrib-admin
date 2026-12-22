import React from 'react';
import { Edit3, Eye, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useResourceCollection from '../hooks/useResourceCollection';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import type { DataEntity } from '../types/admin';

export default function MaterialListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const repository = useRepository();
  const collection = useResourceCollection('materials');
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const deleteMaterial = async (row: DataEntity) => {
    if (!row.id || !window.confirm(`Delete "${row.name}"?`)) return;
    setDeletingId(row.id);
    try {
      await repository.delete('materials', [row.id]);
      toast.push('Material deleted.', 'success');
      await collection.refresh();
    } catch {
      toast.push('Unable to delete material.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Technical Library
          </p>
          <h1 className="mt-1 text-2xl font-bold text-charcoal sm:text-3xl">Materials</h1>
          <p className="mt-2 max-w-2xl text-sm text-charcoal-light">
            Maintain thermoplastic material families, grades, and usage guidance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/materials/new')}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-white shadow-card transition-colors hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Material
        </button>
      </header>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface-raised p-3 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search materials</span>
            <input
              value={collection.query}
              onChange={(event) => collection.setQuery(event.target.value)}
              placeholder="Search name, slug, brand, or description..."
              className="h-10 w-full rounded-2xl border border-border bg-surface px-3 text-sm text-charcoal outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
            />
          </label>
          <button
            type="button"
            onClick={() => void collection.refresh()}
            disabled={collection.loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-4 text-sm font-semibold text-charcoal transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${collection.loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {collection.loading ? (
          <div className="grid gap-3" aria-live="polite">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-20 animate-pulse rounded-3xl border border-border bg-surface-subtle"
              />
            ))}
          </div>
        ) : collection.error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
            <p className="font-semibold text-red-800">Unable to load materials</p>
            <p className="mt-1 text-sm text-red-700">{collection.error}</p>
          </div>
        ) : collection.rows.length === 0 ? (
          <div className="rounded-3xl border border-border bg-surface-raised p-10 text-center">
            <p className="font-semibold text-charcoal">No materials found</p>
            <p className="mt-1 text-sm text-charcoal-light">
              Adjust the search or create a new material.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-3xl border border-border bg-surface-raised lg:block">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="border-b border-divider bg-surface-subtle">
                  <tr>
                    <SortableHeader
                      label="Material Information"
                      sortKey="name"
                      collectionSortKey={String(collection.sortKey)}
                      collectionSortDirection={collection.sortDirection}
                      onSort={collection.setSort}
                    />
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Brand
                    </th>
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Description
                    </th>
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Additional Information
                    </th>
                    <th className="rounded-tr-3xl px-4 py-3 text-right text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {collection.rows.map((row) => (
                    <tr
                      key={row.id}
                      className="align-top transition-colors hover:bg-surface-subtle"
                    >
                      <td className="px-4 py-4">
                        <p className="font-bold text-charcoal">{row.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">/{row.slug || '-'}</p>
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-charcoal">
                        {row.brand || 'Not configured'}
                      </td>
                      <td className="max-w-[26rem] px-4 py-4 text-sm leading-6 text-charcoal-light">
                        <span
                          className="block truncate"
                          title={row.description || 'Not configured'}
                        >
                          {row.description || 'Not configured'}
                        </span>
                      </td>
                      <td className="max-w-[18rem] px-4 py-4">
                        <div className="space-y-1 text-xs text-charcoal-light">
                          {row.tagline && <p className="line-clamp-2">{row.tagline}</p>}
                          {(row.minTemp || row.maxTemp) && (
                            <p>
                              Temperature: {row.minTemp || '—'} to {row.maxTemp || '—'}
                            </p>
                          )}
                          <p>{row.keyProperties?.length ?? 0} key properties</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex justify-end gap-1">
                          <ActionButton
                            label="View"
                            icon={<Eye className="h-4 w-4" />}
                            onClick={() => navigate(`/materials/${row.id}`)}
                          />
                          <ActionButton
                            label="Edit"
                            icon={<Edit3 className="h-4 w-4" />}
                            onClick={() => navigate(`/materials/${row.id}/edit`)}
                          />
                          <ActionButton
                            label="Delete"
                            icon={<Trash2 className="h-4 w-4" />}
                            danger
                            disabled={deletingId === row.id}
                            onClick={() => void deleteMaterial(row)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 lg:hidden">
              {collection.rows.map((row) => (
                <article key={row.id} className="rounded-3xl border border-border bg-surface-raised p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-bold text-charcoal">{row.name}</h2>
                      <p className="mt-1 text-xs text-muted-foreground">/{row.slug || '-'}</p>
                    </div>
                    <div className="flex gap-1">
                      <ActionButton
                        label="View"
                        icon={<Eye className="h-4 w-4" />}
                        onClick={() => navigate(`/materials/${row.id}`)}
                      />
                      <ActionButton
                        label="Edit"
                        icon={<Edit3 className="h-4 w-4" />}
                        onClick={() => navigate(`/materials/${row.id}/edit`)}
                      />
                    </div>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm">
                    <DetailItem label="Brand" value={row.brand || 'Not configured'} />
                    <DetailItem label="Description" value={row.description || 'Not configured'} />
                    <DetailItem label="Tagline" value={row.tagline || 'Not configured'} />
                    <DetailItem
                      label="Temperature"
                      value={
                        row.minTemp || row.maxTemp
                          ? `${row.minTemp || '—'} to ${row.maxTemp || '—'}`
                          : 'Not configured'
                      }
                    />
                  </dl>
                  <button
                    type="button"
                    onClick={() => void deleteMaterial(row)}
                    disabled={deletingId === row.id}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-2xl border border-red-200 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </article>
              ))}
            </div>

            <Pagination
              page={collection.page}
              totalPages={collection.totalPages}
              onPageChange={collection.setPage}
            />
          </>
        )}
      </section>
    </main>
  );
}

function SortableHeader({
  label,
  sortKey,
  collectionSortKey,
  collectionSortDirection,
  onSort,
}: {
  label: string;
  sortKey: keyof DataEntity;
  collectionSortKey: string;
  collectionSortDirection: 'asc' | 'desc';
  onSort: (key: keyof DataEntity) => void;
}) {
  const active = collectionSortKey === String(sortKey);
  return (
    <th className="rounded-tl-3xl px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
      <button type="button" onClick={() => onSort(sortKey)} className="hover:text-primary">
        {label} {active ? (collectionSortDirection === 'asc' ? '▲' : '▼') : ''}
      </button>
    </th>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  danger = false,
  disabled = false,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
        danger
          ? 'border-red-200 text-red-700 hover:border-red-400'
          : 'border-border text-charcoal-light hover:border-primary hover:text-primary'
      }`}
    >
      {icon}
    </button>
  );
}

function DetailItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
      <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="text-charcoal-light">{value}</dd>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-end gap-2" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className="h-9 rounded-2xl border border-border px-3 text-sm disabled:opacity-40"
      >
        Previous
      </button>
      <span className="text-sm text-charcoal-light">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        className="h-9 rounded-2xl border border-border px-3 text-sm disabled:opacity-40"
      >
        Next
      </button>
    </nav>
  );
}
