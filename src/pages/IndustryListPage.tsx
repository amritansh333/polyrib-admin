import React from 'react';
import {
  Building2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Image as ImageIcon,
  Package,
  Layers3,
  Sparkles,
  Search,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useResourceCollection from '../hooks/useResourceCollection';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { DataEntity } from '../types/admin';

type Industry = Omit<DataEntity, 'materials' | 'industries'> & {
  subtitle?: string;
  intro?: string;
  capabilities?: string[];
  standards?: string[];
  details?: Array<{ product?: { name?: string; use?: string[]; path?: string } }>;
  materials?: Array<{ name?: string; path?: string }>;
};

export default function IndustryListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const collection = useResourceCollection('industries');
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [deleteName, setDeleteName] = React.useState('');

  const industries = collection.rows as Industry[];

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await repository.delete('industries', [deleteId]);
      toast.push('Industry deleted.', 'success');
      setDeleteId(null);
      await collection.refresh();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to delete this industry.', 'error');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <nav className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span>Admin</span><span>/</span><span className="text-primary">Industries</span>
          </nav>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-3xl font-bold leading-tight text-charcoal">Industries</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Manage industry listings, capabilities, materials, products, and SEO.
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/industries/new')}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" /> New Industry
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-divider bg-surface p-3 shadow-sm md:flex-row md:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={collection.query}
            onChange={(event) => collection.setQuery(event.target.value)}
            placeholder="Search industries by name or slug..."
            className="h-11 w-full rounded-xl border border-divider bg-white pl-10 pr-3 text-sm text-charcoal outline-none transition focus:border-primary"
          />
        </label>
        <select
          value={String(collection.sortKey)}
          onChange={(event) => {
            collection.setSort(event.target.value as keyof DataEntity);
          }}
          className="h-11 rounded-xl border border-divider bg-white px-3 text-sm font-semibold text-charcoal outline-none"
        >
          <option value="name">Name A–Z / Z–A</option>
          <option value="order">Display order</option>
          <option value="createdAt">Newest / Oldest</option>
        </select>
        <button
          type="button"
          onClick={() => void collection.refresh()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-white px-4 text-sm font-bold text-charcoal"
        >
          <RefreshCw className={`h-4 w-4 ${collection.loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {collection.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-2xl border border-divider bg-white" />
          ))}
        </div>
      ) : collection.error ? (
        <div className="rounded-2xl border border-divider bg-white p-10 text-center">
          <p className="font-bold text-charcoal">Unable to load industries</p>
          <p className="mt-1 text-sm text-muted-foreground">{collection.error}</p>
        </div>
      ) : industries.length === 0 ? (
        <div className="rounded-2xl border border-divider bg-white px-6 py-16 text-center">
          <Building2 className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-3 font-bold text-charcoal">No industries found</p>
          <p className="mt-1 text-sm text-muted-foreground">Create an industry or adjust your search.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {industries.map((industry) => {
            const primary =
              industry.images?.find((image) => image.id === industry.primaryImageId) ??
              industry.images?.[0];
            return (
              <article
                key={industry.id}
                className="group flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-divider bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/industries/${industry.id}`)}
                  className="relative h-40 w-full overflow-hidden bg-surface-subtle text-left"
                >
                  {primary?.url ? (
                    <img
                      src={resolveAdminAssetUrl(primary.url)}
                      alt={primary.alt || industry.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
                      <Building2 className="h-10 w-10" />
                      <span className="mt-2 text-xs font-bold uppercase tracking-wider">Industry image</span>
                    </div>
                  )}
                  <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${primary ? 'bg-emerald-50 text-emerald-700' : 'bg-surface text-muted-foreground'}`}>
                    {primary ? 'Image available' : 'No image'}
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-charcoal">{industry.name || 'Untitled industry'}</h2>
                      <p className="mt-0.5 truncate font-mono text-xs text-primary">/{industry.slug || '-'}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-surface-subtle px-2 py-1 text-xs font-bold text-charcoal-light">
                      #{Number(industry.order ?? 0)}
                    </span>
                  </div>
                  {industry.subtitle && <p className="mt-2 line-clamp-1 text-sm font-semibold text-charcoal-light">{industry.subtitle}</p>}
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                    {industry.description || industry.intro || 'No description provided.'}
                  </p>
                  <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
                    <Metric icon={<Package />} value={industry.details?.length ?? 0} label="Products" />
                    <Metric icon={<Layers3 />} value={industry.materials?.length ?? 0} label="Materials" />
                    <Metric icon={<Sparkles />} value={industry.capabilities?.length ?? 0} label="Capabilities" />
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-divider pt-3">
                    <CardAction label="View" icon={<Eye />} onClick={() => navigate(`/industries/${industry.id}`)} />
                    <CardAction label="Edit" icon={<Pencil />} onClick={() => navigate(`/industries/${industry.id}/edit`)} />
                    <CardAction
                      label="Delete"
                      icon={<Trash2 />}
                      danger
                      onClick={() => {
                        setDeleteId(industry.id);
                        setDeleteName(industry.name);
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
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
              This action also removes the industry image directory. Deletion is blocked if products still reference this industry.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="rounded-xl border border-divider px-4 py-2 text-sm font-bold">Cancel</button>
              <button type="button" onClick={() => void confirmDelete()} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white">Delete industry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="rounded-xl border border-divider bg-surface-subtle px-2 py-2 text-center">
      <div className="mx-auto flex h-4 w-4 items-center justify-center text-primary [&>svg]:h-4 [&>svg]:w-4">{icon}</div>
      <p className="mt-1 text-sm font-bold text-charcoal">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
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
