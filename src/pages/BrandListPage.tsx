import React from 'react';
import { Edit3, Eye, Image as ImageIcon, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

type BrandRow = any;

export default function BrandListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<BrandRow[]>([]);
  const [total, setTotal] = React.useState(0);
  const [query, setQuery] = React.useState('');
  const [subCategory, setSubCategory] = React.useState('all');
  const [material, setMaterial] = React.useState('all');
  const [experience, setExperience] = React.useState('all');
  const [subcategories, setSubcategories] = React.useState<any[]>([]);
  const [materials, setMaterials] = React.useState<any[]>([]);
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      repository.list('subcategories', { pageSize: 200 }),
      repository.list('materials', { pageSize: 200 }),
    ]).then(([subcategoryResult, materialResult]) => {
      if (!active) return;
      setSubcategories(subcategoryResult.rows ?? []);
      setMaterials(materialResult.rows ?? []);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [repository]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await repository.list('brands', {
        query,
        page,
        pageSize: 12,
        subCategory,
        material,
        experience,
      } as any);
      setRows(result.rows);
      setTotal(result.total);
      setPages(result.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load brands.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, subCategory, material, experience]);

  React.useEffect(() => { void load(); }, [load]);

  const remove = async (row: BrandRow) => {
    if (!window.confirm(`Delete brand "${row.name}"? This will also remove its uploaded images.`)) return;
    try {
      await repository.delete('brands', [row.id]);
      toast.push('Brand deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete brand.', 'error');
    }
  };

  const clearFilters = () => {
    setQuery('');
    setSubCategory('all');
    setMaterial('all');
    setExperience('all');
    setPage(1);
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Brand Portfolio</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="text-3xl font-bold text-charcoal">Brands</h1>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{total} total</span>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Manage brand families, subcategory relationships, material associations, and image galleries.</p>
        </div>
        <button type="button" onClick={() => navigate('/brands/new')} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition hover:bg-primary/90">
          <Plus className="h-4 w-4" /> New Brand
        </button>
      </header>

      <div className="mb-5 grid gap-3 rounded-2xl border border-divider bg-white p-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_220px_220px_180px_auto]">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search name or slug" className="h-10 w-full rounded-xl border border-divider pl-9 pr-3 text-sm outline-none focus:border-primary" />
        </label>
        <select value={subCategory} onChange={(event) => { setSubCategory(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm outline-none focus:border-primary">
          <option value="all">All subcategories</option>
          {subcategories.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
        <select value={material} onChange={(event) => { setMaterial(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm outline-none focus:border-primary">
          <option value="all">All materials</option>
          {materials.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
        <select value={experience} onChange={(event) => { setExperience(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm outline-none focus:border-primary">
          <option value="all">All experiences</option>
          <option value="semi_finished">Semi Finished</option>
          <option value="machine_components">Machine Components</option>
        </select>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-divider px-3 text-sm font-semibold text-charcoal transition hover:border-primary/40"><RefreshCw className="h-4 w-4" /> Refresh</button>
          <button type="button" onClick={clearFilters} className="h-10 rounded-xl px-3 text-xs font-bold text-muted-foreground hover:text-primary">Clear</button>
        </div>
      </div>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-96 animate-pulse rounded-2xl border border-divider bg-surface-subtle" />)}
        </div>
      )}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-700">{error}</div>
      )}
      {!loading && !error && rows.length === 0 && (
        <div className="rounded-2xl border border-divider bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted-foreground"><Search className="h-5 w-5" /></div>
          <h2 className="mt-3 font-bold text-charcoal">No brands found</h2>
          <p className="mt-1 text-sm text-muted-foreground">Try changing your search or filters.</p>
        </div>
      )}
      {!loading && !error && rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((row) => {
            const images = Array.isArray(row.images) ? row.images : [];
            const primary = images.find((image: any) => image.id === row.primaryImageId || image.isPrimary) ?? images[0];
            const description = Array.isArray(row.descriptionArray) ? row.descriptionArray : Array.isArray(row.description) ? row.description : row.description ? [row.description] : [];
            const subcategory = row.subCategory && typeof row.subCategory === 'object' ? row.subCategory : null;
            const materialList = Array.isArray(row.materials) ? row.materials : [];
            return (
              <article key={row.id} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-divider bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                <div className="relative h-44 overflow-hidden bg-surface-subtle">
                  {primary?.url ? (
                    <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-full w-full object-contain p-3" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground"><ImageIcon className="h-8 w-8" /><span className="text-xs font-semibold">Brand image pending</span></div>
                  )}
                  {primary && <span className="absolute left-3 top-3 rounded-full bg-charcoal/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Primary image</span>}
                  <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-charcoal shadow-sm">{images.length} image{images.length === 1 ? '' : 's'}</span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="truncate text-lg font-bold text-charcoal" title={row.name}>{row.name}</h2>
                  <p className="mt-0.5 truncate font-mono text-xs text-primary">/{row.slug}</p>
                  <p className="mt-3 line-clamp-3 min-h-[60px] text-sm leading-5 text-charcoal-light">{description.length ? description.join(' ') : 'No description added.'}</p>
                  <div className="mt-3 space-y-2 border-t border-divider pt-3">
                    <div className="flex items-center justify-between gap-2 text-xs"><span className="text-muted-foreground">Subcategory</span><span className="max-w-[65%] truncate font-bold text-charcoal">{subcategory?.name || row.subCategoryName || '-'}</span></div>
                    <div className="text-xs"><span className="text-muted-foreground">Materials</span><div className="mt-1.5 flex flex-wrap gap-1">{materialList.length ? materialList.slice(0, 3).map((entry: any, index: number) => <span key={String(entry.id || entry._id || entry || index)} className="rounded-full bg-surface-subtle px-2 py-1 font-semibold text-charcoal">{typeof entry === 'object' ? entry.name : entry}</span>) : <span className="text-muted-foreground">None</span>}{materialList.length > 3 && <span className="rounded-full bg-primary/10 px-2 py-1 font-bold text-primary">+{materialList.length - 3}</span>}</div></div>
                    <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">Display order</span><span className="font-bold text-charcoal">{row.order ?? 99}</span></div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-divider pt-3">
                    <button type="button" onClick={() => navigate(`/brands/${row.id}`)} className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-divider text-xs font-bold text-primary hover:border-primary/40"><Eye className="h-3.5 w-3.5" />View</button>
                    <button type="button" onClick={() => navigate(`/brands/${row.id}/edit`)} className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-divider text-xs font-bold text-charcoal hover:border-primary/40"><Edit3 className="h-3.5 w-3.5" />Edit</button>
                    <button type="button" onClick={() => void remove(row)} className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-red-200 text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" />Delete</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {!loading && rows.length > 0 && (
        <div className="mt-5 flex items-center justify-between rounded-2xl border border-divider bg-white px-4 py-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="h-9 rounded-xl border border-divider px-3 font-semibold disabled:opacity-40">Previous</button>
          <span className="text-muted-foreground">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((current) => current + 1)} className="h-9 rounded-xl border border-divider px-3 font-semibold disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
