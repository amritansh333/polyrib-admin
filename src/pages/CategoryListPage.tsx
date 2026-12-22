import React from 'react';
import { Eye, Edit3, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

type CategoryRow = {
  id: string;
  name?: string;
  slug?: string;
  experience?: string;
  order?: number;
  description?: string;
  images?: Array<{ id: string; url: string; alt?: string }>;
  primaryImageId?: string | null;
  subCategories?: unknown[];
  updatedAt?: string;
};

export default function CategoryListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<CategoryRow[]>([]);
  const [query, setQuery] = React.useState('');
  const [experience, setExperience] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await repository.list('categories', {
        query,
        page,
        pageSize: 12,
        experience,
      } as any);
      setRows(result.rows as CategoryRow[]);
      setPages(result.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, experience]);

  React.useEffect(() => { void load(); }, [load]);

  const remove = async (row: CategoryRow) => {
    if (!window.confirm(`Delete category "${row.name ?? row.slug}"?`)) return;
    try {
      await repository.delete('categories', [row.id]);
      toast.push('Category deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete category.', 'error');
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Catalog</p>
          <h1 className="mt-1 text-2xl font-bold text-charcoal">Categories</h1>
        </div>
        <button className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate('/categories/new')}>
          <Plus className="h-4 w-4" /> New Category
        </button>
      </div>

      <div className="grid gap-3 rounded-3xl border border-divider bg-white p-3 md:grid-cols-[1fr_220px_auto]">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search categories..." className="rounded-2xl border border-divider px-3 py-2 text-sm" />
        <select value={experience} onChange={(e) => { setExperience(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm">
          <option value="all">All experiences</option>
          <option value="semi_finished">Semi Finished</option>
          <option value="machine_components">Machine Components</option>
        </select>
        <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-divider px-3 py-2 text-sm" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      {loading && <div className="rounded-3xl border border-divider bg-white p-8 text-sm text-muted-foreground">Loading categories...</div>}
      {error && <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {!loading && !error && rows.length === 0 && <div className="rounded-3xl border border-divider bg-white p-10 text-center text-sm text-muted-foreground">No categories found.</div>}

      {!loading && rows.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const primary = row.images?.find((image) => image.id === row.primaryImageId) ?? row.images?.[0];
            return (
              <article key={row.id} className="overflow-hidden rounded-3xl border border-divider bg-white">
                {primary?.url ? (
                  <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name || 'Category'} className="h-40 w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-surface-subtle text-sm text-muted-foreground">No image</div>
                )}
                <div className="space-y-3 p-4">
                  <div>
                    <h2 className="text-lg font-bold text-charcoal">{row.name || '-'}</h2>
                    <p className="text-xs text-muted-foreground">/{row.slug || '-'}</p>
                  </div>
                  <p className="line-clamp-2 min-h-10 text-sm text-charcoal-light">{row.description || 'No description'}</p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-surface-subtle px-2 py-1">{row.experience === 'machine_components' ? 'Machine Components' : 'Semi Finished'}</span>
                    <span className="rounded-full bg-surface-subtle px-2 py-1">{row.subCategories?.length ?? 0} subcategories</span>
                    <span className="rounded-full bg-surface-subtle px-2 py-1">Order {row.order ?? 99}</span>
                  </div>
                  {row.updatedAt && <p className="text-xs text-muted-foreground">Updated {formatDate(row.updatedAt)}</p>}
                  <div className="flex gap-2 border-t border-divider pt-3">
                    <button className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => navigate(`/categories/${row.id}`)}><Eye className="h-4 w-4" /> View</button>
                    <button className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => navigate(`/categories/${row.id}/edit`)}><Edit3 className="h-4 w-4" /> Edit</button>
                    <button className="ml-auto inline-flex items-center gap-1 text-sm text-red-600" onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /> Delete</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="flex items-center justify-between text-sm">
        <button className="rounded-2xl border border-divider px-3 py-2 disabled:opacity-50" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
        <span className="text-muted-foreground">Page {page} of {pages}</span>
        <button className="rounded-2xl border border-divider px-3 py-2 disabled:opacity-50" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString();
}
