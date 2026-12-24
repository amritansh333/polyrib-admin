import React from 'react';
import {
  ArrowDownUp,
  Beaker,
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Thermometer,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useResourceCollection from '../hooks/useResourceCollection';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import type { DataEntity } from '../types/admin';

type MaterialEntity = DataEntity & {
  brand?: string;
  desc?: string[];
  keyProperties?: string[];
  minTemp?: string;
  maxTemp?: string;
  tagline?: string;
};

export default function MaterialListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const collection = useResourceCollection('materials');
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [deleteName, setDeleteName] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);
  const materials = collection.rows as MaterialEntity[];

  const confirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await repository.delete('materials', [deleteId]);
      toast.push('Material deleted.', 'success');
      setDeleteId(null);
      await collection.refresh();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to delete material.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <nav className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span>Admin</span><span>/</span><span className="text-primary">Materials</span>
          </nav>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
              <Beaker className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-3xl font-bold leading-tight text-charcoal">Materials</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Manage engineering material families, technical properties, temperatures, and SEO.
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/materials/new')}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" /> New Material
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-divider bg-surface p-3 shadow-sm md:flex-row md:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={collection.query}
            onChange={(event) => collection.setQuery(event.target.value)}
            placeholder="Search material name, brand, or slug..."
            className="h-11 w-full rounded-xl border border-divider bg-white pl-10 pr-3 text-sm text-charcoal outline-none transition focus:border-primary"
          />
        </label>
        <label className="relative">
          <ArrowDownUp className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <select
            value={String(collection.sortKey)}
            onChange={(event) => collection.setSort(event.target.value as keyof DataEntity)}
            className="h-11 min-w-44 rounded-xl border border-divider bg-white pl-9 pr-3 text-sm font-semibold text-charcoal outline-none"
          >
            <option value="name">Name A-Z / Z-A</option>
            <option value="order">Display order</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => void collection.refresh()}
          disabled={collection.loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-white px-4 text-sm font-bold text-charcoal disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${collection.loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {collection.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-80 animate-pulse rounded-2xl border border-divider bg-white" />
          ))}
        </div>
      ) : collection.error ? (
        <div className="rounded-2xl border border-divider bg-white p-10 text-center">
          <p className="font-bold text-charcoal">Unable to load materials</p>
          <p className="mt-1 text-sm text-muted-foreground">{collection.error}</p>
        </div>
      ) : materials.length === 0 ? (
        <div className="rounded-2xl border border-divider bg-white px-6 py-16 text-center">
          <Beaker className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-3 font-bold text-charcoal">No materials found</p>
          <p className="mt-1 text-sm text-muted-foreground">Create a material or adjust your search.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {materials.map((material) => (
            <article
              key={material.id}
              className="group flex min-h-[390px] flex-col overflow-hidden rounded-2xl border border-divider bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => navigate(`/materials/${material.id}`)}
                className="relative flex h-32 items-center justify-between overflow-hidden bg-gradient-to-br from-sky-50 via-cyan-50 to-slate-100 px-5 text-left"
              >
                <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full border-[18px] border-white/55" />
                <div className="relative min-w-0">
                  <span className="rounded-full border border-primary/15 bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                    {material.brand || 'Unbranded'}
                  </span>
                  <p className="mt-3 max-w-[220px] text-2xl font-black tracking-tight text-charcoal">
                    {material.name || 'Untitled material'}
                  </p>
                </div>
                <Beaker className="relative h-10 w-10 text-primary/50" />
              </button>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {material.title && (
                      <p className="line-clamp-1 text-sm font-bold text-charcoal-light">{material.title}</p>
                    )}
                    <p className="mt-1 truncate font-mono text-xs text-primary">/{material.slug || '-'}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-surface-subtle px-2 py-1 text-xs font-bold text-charcoal-light">
                    #{Number(material.order ?? 0)}
                  </span>
                </div>
                {material.tagline && (
                  <p className="mt-3 line-clamp-1 text-sm font-semibold text-charcoal">{material.tagline}</p>
                )}
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {material.description || material.desc?.[0] || 'No description provided.'}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <TemperatureMetric label="Minimum" value={material.minTemp} />
                  <TemperatureMetric label="Maximum" value={material.maxTemp} />
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl border border-divider bg-surface-subtle px-3 py-2">
                  <span className="text-xs font-semibold text-muted-foreground">Key properties</span>
                  <span className="rounded-lg bg-white px-2 py-1 text-sm font-bold text-primary">
                    {material.keyProperties?.length ?? 0}
                  </span>
                </div>

                <div className="mt-auto grid grid-cols-3 gap-2 border-t border-divider pt-4">
                  <CardAction label="View" icon={<Eye />} onClick={() => navigate(`/materials/${material.id}`)} />
                  <CardAction label="Edit" icon={<Edit3 />} onClick={() => navigate(`/materials/${material.id}/edit`)} />
                  <CardAction
                    label="Delete"
                    icon={<Trash2 />}
                    danger
                    onClick={() => {
                      setDeleteId(material.id);
                      setDeleteName(material.name);
                    }}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {collection.totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <button type="button" disabled={collection.page <= 1} onClick={() => collection.setPage(collection.page - 1)} className="rounded-xl border border-divider bg-white px-3 py-2 text-sm font-bold disabled:opacity-40">Previous</button>
          <span className="text-sm text-muted-foreground">Page {collection.page} of {collection.totalPages}</span>
          <button type="button" disabled={collection.page >= collection.totalPages} onClick={() => collection.setPage(collection.page + 1)} className="rounded-xl border border-divider bg-white px-3 py-2 text-sm font-bold disabled:opacity-40">Next</button>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-divider bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-charcoal">Delete {deleteName}?</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              This removes the material and may affect related product associations.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="rounded-xl border border-divider px-4 py-2 text-sm font-bold">Cancel</button>
              <button type="button" disabled={deleting} onClick={() => void confirmDelete()} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                {deleting ? 'Deleting...' : 'Delete material'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TemperatureMetric({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-xl border border-divider bg-surface-subtle px-3 py-2">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        <Thermometer className="h-3 w-3 text-primary" /> {label}
      </div>
      <p className="mt-1 text-sm font-bold text-charcoal">{value || 'Not set'}</p>
    </div>
  );
}

function CardAction({ label, icon, danger, onClick }: { label: string; icon: React.ReactNode; danger?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-bold [&>svg]:h-3.5 [&>svg]:w-3.5 ${
        danger ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-divider text-charcoal-light hover:border-primary/30 hover:text-primary'
      }`}
    >
      {icon}{label}
    </button>
  );
}
