import React from 'react';
import { Edit3, Eye, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

const experienceLabel = (value: unknown) =>
  value === 'machine_components' ? 'Machine Components' : 'Semi Finished';

const descriptionText = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((entry) => entry !== null && entry !== undefined).map(String).join(' ')
    : value
      ? String(value)
      : 'No description available.';

export default function SubcategoryListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<Array<{ id: string; name: string }>>([]);
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [experience, setExperience] = React.useState('all');
  const [sort, setSort] = React.useState('order:asc');
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    void repository.list('categories', { pageSize: 200 })
      .then((result) => setCategories(result.rows.map((row: any) => ({
        id: row.id,
        name: row.name || row.slug || row.id,
      }))))
      .catch(() => setCategories([]));
  }, [repository]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sortKey, sortDirection] = sort.split(':');
      const result = await repository.list('subcategories', {
        query,
        page,
        pageSize: 12,
        category,
        experience,
        sortKey,
        sortDirection,
      } as any);
      setRows(result.rows);
      setPages(result.totalPages || 1);
      setTotal(result.total || result.rows.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load subcategories.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, category, experience, sort]);

  React.useEffect(() => { void load(); }, [load]);

  const remove = async (row: any) => {
    if (!window.confirm(`Delete subcategory "${row.name}"?`)) return;
    try {
      await repository.delete('subcategories', [row.id]);
      toast.push('Subcategory deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete subcategory.', 'error');
    }
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
    setExperience('all');
    setSort('order:asc');
    setPage(1);
  };

  return (
    <div className="min-w-0 space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Catalog Management</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal">Subcategories</h1>
          <p className="mt-1 text-sm text-muted-foreground">{total} subcategories in the catalog</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/subcategories/new')}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Create Subcategory
        </button>
      </header>

      <section className="rounded-[28px] border border-divider bg-white p-3 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_220px_220px_180px_auto]">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder="Search name or slug..."
              className="h-11 w-full rounded-2xl border border-divider bg-surface-subtle/40 pl-10 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </label>
          <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="h-11 rounded-2xl border border-divider bg-white px-3 text-sm">
            <option value="all">All categories</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select value={experience} onChange={(event) => { setExperience(event.target.value); setPage(1); }} className="h-11 rounded-2xl border border-divider bg-white px-3 text-sm">
            <option value="all">All experiences</option>
            <option value="semi_finished">Semi Finished</option>
            <option value="machine_components">Machine Components</option>
          </select>
          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="h-11 rounded-2xl border border-divider bg-white px-3 text-sm">
            <option value="order:asc">Order: ascending</option>
            <option value="order:desc">Order: descending</option>
            <option value="name:asc">Name: A-Z</option>
            <option value="name:desc">Name: Z-A</option>
          </select>
          <div className="flex gap-2">
            <button type="button" onClick={clearFilters} title="Clear filters" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-divider text-muted-foreground hover:text-charcoal"><X className="h-4 w-4" /></button>
            <button type="button" onClick={() => void load()} title="Refresh" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-divider px-3 text-sm font-semibold hover:bg-surface-subtle"><RefreshCw className="h-4 w-4" /> Refresh</button>
          </div>
        </div>
      </section>

      {loading && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-80 animate-pulse rounded-[28px] border border-divider bg-white" />)}</div>}
      {error && <div className="rounded-[28px] border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>}
      {!loading && !error && rows.length === 0 && (
        <div className="rounded-[28px] border border-divider bg-white px-6 py-16 text-center">
          <p className="font-bold text-charcoal">No subcategories found</p>
          <p className="mt-1 text-sm text-muted-foreground">Try changing your search or filters.</p>
        </div>
      )}

      {!loading && rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((row) => {
            const images = Array.isArray(row.images) ? [...row.images].sort((a: any, b: any) => Number(a.order ?? 0) - Number(b.order ?? 0)) : [];
            const primary = images.find((image: any) => image.id === row.primaryImageId)
              || images.find((image: any) => image.isPrimary)
              || images[0];
            const categoryName = typeof row.category === 'object'
              ? row.categoryName || row.category.name
              : row.categoryName || categories.find((item) => item.id === row.category)?.name;
            const materials = Array.isArray(row.materials) ? row.materials : [];
            const applications = Array.isArray(row.applications) ? row.applications : [];
            const downloads = row.downloadRecords ? row.downloadRecords : (Array.isArray(row.downloads) ? row.downloads : []);
            return (
              <article key={row.id} className="group flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-divider bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]">
                <button type="button" onClick={() => navigate(`/subcategories/${row.id}`)} className="relative h-44 w-full overflow-hidden bg-surface-subtle">
                  {primary?.url
                    ? <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                    : <div className="flex h-full items-center justify-center text-sm font-semibold text-muted-foreground">No image available</div>}
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-charcoal shadow-sm">Order {row.order ?? 99}</span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="truncate text-lg font-bold text-charcoal" title={row.name}>{row.name}</h2>
                  <p className="mt-0.5 truncate text-xs text-primary">/{row.slug}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-bold text-cyan-800">{categoryName || 'Unassigned category'}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">{experienceLabel(row.experience)}</span>
                  </div>
                  <p className="mt-3 line-clamp-3 min-h-[60px] text-sm leading-5 text-charcoal-light">{descriptionText(row.descriptionArray ?? row.description)}</p>
                  {row.heroTitle && <p className="mt-3 truncate text-xs font-bold text-charcoal">Hero: {row.heroTitle}</p>}
                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-divider pt-3 text-xs">
                    <div className="rounded-xl bg-surface-subtle p-2"><dt className="text-muted-foreground">Images</dt><dd className="mt-0.5 font-bold text-charcoal">{images.length}</dd></div>
                    <div className="rounded-xl bg-surface-subtle p-2"><dt className="text-muted-foreground">Materials</dt><dd className="mt-0.5 font-bold text-charcoal">{materials.length}</dd></div>
                    <div className="rounded-xl bg-surface-subtle p-2"><dt className="text-muted-foreground">Applications</dt><dd className="mt-0.5 font-bold text-charcoal">{applications.length}</dd></div>
                    <div className="rounded-xl bg-surface-subtle p-2"><dt className="text-muted-foreground">Downloads</dt><dd className="mt-0.5 font-bold text-charcoal">{Array.isArray(downloads) ? downloads.length : 0}</dd></div>
                  </dl>
                  <div className="mt-4 flex items-center gap-1 border-t border-divider pt-3">
                    <button type="button" onClick={() => navigate(`/subcategories/${row.id}`)} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-xs font-bold text-primary hover:bg-primary/10"><Eye className="h-4 w-4" /> View</button>
                    <button type="button" onClick={() => navigate(`/subcategories/${row.id}/edit`)} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-xs font-bold text-primary hover:bg-primary/10"><Edit3 className="h-4 w-4" /> Edit</button>
                    <button type="button" onClick={() => void remove(row)} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Delete</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <nav className="flex items-center justify-between gap-3" aria-label="Pagination">
        <button type="button" className="h-10 rounded-2xl border border-divider bg-white px-4 text-sm font-semibold disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
        <span className="text-sm text-muted-foreground">Page <b className="text-charcoal">{page}</b> of <b className="text-charcoal">{pages}</b></span>
        <button type="button" className="h-10 rounded-2xl border border-divider bg-white px-4 text-sm font-semibold disabled:opacity-40" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>Next</button>
      </nav>
    </div>
  );
}
