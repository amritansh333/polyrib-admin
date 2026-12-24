import React from 'react';
import {
  Edit3,
  Eye,
  Grid2X2,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

type Option = { id: string; name: string; raw?: any };

const refName = (value: unknown) => {
  if (!value) return '-';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const ref = value as { name?: string; title?: string; slug?: string };
    return ref.name || ref.title || ref.slug || '-';
  }
  return String(value);
};

const experienceName = (value: unknown) =>
  value === 'machine_components' ? 'Machine Components' : 'Semi-Finished';

export default function ProductListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<any[]>([]);
  const [countRows, setCountRows] = React.useState<any[]>([]);
  const [options, setOptions] = React.useState<{
    categories: Option[];
    subcategories: Option[];
    brands: Option[];
    materials: Option[];
    industries: Option[];
  }>({ categories: [], subcategories: [], brands: [], materials: [], industries: [] });
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [subCategory, setSubCategory] = React.useState('all');
  const [brand, setBrand] = React.useState('all');
  const [material, setMaterial] = React.useState('all');
  const [industry, setIndustry] = React.useState('all');
  const [experience, setExperience] = React.useState('all');
  const [visibility, setVisibility] = React.useState('all');
  const [sort, setSort] = React.useState('order:asc');
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [view, setView] = React.useState<'grid' | 'table'>('grid');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      repository.list('categories', { pageSize: 200 }),
      repository.list('subcategories', { pageSize: 200 }),
      repository.list('brands', { pageSize: 200 }),
      repository.list('materials', { pageSize: 200 }),
      repository.list('industries', { pageSize: 200 }),
    ]).then(([categories, subcategories, brands, materials, industries]) => {
      if (!active) return;
      setOptions({
        categories: categories.rows.map(toOption),
        subcategories: subcategories.rows.map(toOption),
        brands: brands.rows.map(toOption),
        materials: materials.rows.map(toOption),
        industries: industries.rows.map(toOption),
      });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [repository]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sortKey, sortDirection] = sort.split(':');
      const [result, all] = await Promise.all([
        repository.list('products', {
          query,
          page,
          pageSize: 12,
          category,
          subCategory,
          brand,
          material,
          industry,
          experience,
          isVisible: visibility,
          sortKey,
          sortDirection,
        } as any),
        repository.list('products', { pageSize: 200 } as any),
      ]);
      setRows(result.rows);
      setTotal(result.total);
      setPages(result.totalPages || 1);
      setCountRows(all.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, category, subCategory, brand, material, industry, experience, visibility, sort]);

  React.useEffect(() => { void load(); }, [load]);

  const remove = async (row: any) => {
    if (!window.confirm(`Delete product "${row.name}"? Its uploaded images will also be removed.`)) return;
    try {
      await repository.delete('products', [row.id]);
      toast.push('Product deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    }
  };

  const availableSubcategories = category === 'all'
    ? options.subcategories
    : options.subcategories.filter((entry) => {
        const parent = referenceId(entry.raw?.category);
        return parent ? String(parent) === String(category) : true;
      });

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
    setSubCategory('all');
    setBrand('all');
    setMaterial('all');
    setIndustry('all');
    setExperience('all');
    setVisibility('all');
    setSort('order:asc');
    setPage(1);
  };

  const semiCount = countRows.filter((row) => row.experience !== 'machine_components').length;
  const machineCount = countRows.filter((row) => row.experience === 'machine_components').length;
  const visibleCount = countRows.filter((row) => row.isVisible !== false).length;
  const hiddenCount = countRows.filter((row) => row.isVisible === false).length;

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Industrial Catalog</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-charcoal">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage semi-finished products and machine components.</p>
        </div>
        <button type="button" onClick={() => navigate('/products/new')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add New Product
        </button>
      </header>

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Metric label="Total products" value={countRows.length || total} tone="bg-slate-900" />
        <Metric label="Semi-Finished" value={semiCount} tone="bg-cyan-700" />
        <Metric label="Machine Components" value={machineCount} tone="bg-violet-700" />
        <Metric label="Visible" value={visibleCount} tone="bg-emerald-700" />
        <Metric label="Hidden" value={hiddenCount} tone="bg-amber-700" />
      </section>

      <section className="mb-5 rounded-2xl border border-divider bg-white p-3 shadow-sm">
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-[minmax(220px,1.4fr)_repeat(4,minmax(150px,1fr))]">
          <label className="relative xl:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search products..." className="h-10 w-full rounded-xl border border-divider pl-9 pr-3 text-sm outline-none focus:border-primary" />
          </label>
          <select value={experience} onChange={(event) => { setExperience(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All experiences</option><option value="semi_finished">Semi-Finished</option><option value="machine_components">Machine Components</option></select>
          <select value={category} onChange={(event) => { setCategory(event.target.value); setSubCategory('all'); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All categories</option>{options.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select value={subCategory} onChange={(event) => { setSubCategory(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All subcategories</option>{availableSubcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select value={brand} onChange={(event) => { setBrand(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All brands</option>{options.brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select value={material} onChange={(event) => { setMaterial(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All materials</option>{options.materials.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select value={industry} onChange={(event) => { setIndustry(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All industries</option>{options.industries.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select value={visibility} onChange={(event) => { setVisibility(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="all">All visibility</option><option value="true">Visible</option><option value="false">Hidden</option></select>
          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="h-10 rounded-xl border border-divider px-3 text-sm"><option value="order:asc">Order: ascending</option><option value="order:desc">Order: descending</option><option value="name:asc">Name: A-Z</option><option value="name:desc">Name: Z-A</option><option value="updatedAt:desc">Recently updated</option></select>
          <div className="flex gap-2">
            <button type="button" onClick={clearFilters} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-divider px-3 text-sm font-semibold"><X className="h-4 w-4" /> Clear</button>
            <button type="button" onClick={() => void load()} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-divider" title="Refresh"><RefreshCw className="h-4 w-4" /></button>
          </div>
        </div>
      </section>

      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{total} {total === 1 ? 'product' : 'products'} found</p>
        <div className="flex rounded-xl border border-divider bg-white p-1">
          <button type="button" onClick={() => setView('grid')} className={`rounded-lg p-2 ${view === 'grid' ? 'bg-primary text-white' : 'text-muted-foreground'}`} title="Card view"><Grid2X2 className="h-4 w-4" /></button>
          <button type="button" onClick={() => setView('table')} className={`rounded-lg p-2 ${view === 'table' ? 'bg-primary text-white' : 'text-muted-foreground'}`} title="Table view"><Table2 className="h-4 w-4" /></button>
        </div>
      </div>

      {loading && <div className={view === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'space-y-3'}>{Array.from({ length: 8 }).map((_, index) => <div key={index} className={view === 'grid' ? 'h-96 animate-pulse rounded-2xl border border-divider bg-white' : 'h-24 animate-pulse rounded-2xl border border-divider bg-white'} />)}</div>}
      {!loading && error && <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-700">{error}</div>}
      {!loading && !error && rows.length === 0 && <div className="rounded-2xl border border-divider bg-white px-6 py-16 text-center"><Search className="mx-auto h-8 w-8 text-muted-foreground" /><h2 className="mt-3 font-bold text-charcoal">No products found</h2><p className="mt-1 text-sm text-muted-foreground">Try changing the search or active filters.</p></div>}

      {!loading && !error && view === 'grid' && rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((row) => <ProductCard key={row.id} row={row} navigate={navigate} remove={remove} />)}
        </div>
      )}

      {!loading && !error && view === 'table' && rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-divider bg-white">
          <table className="min-w-[1180px] w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-subtle text-[11px] uppercase tracking-wider text-muted-foreground"><tr><th className="p-3">Product</th><th className="p-3">Experience</th><th className="p-3">Relationships</th><th className="p-3">Media</th><th className="p-3">Status</th><th className="p-3">Updated</th><th className="p-3">Actions</th></tr></thead>
            <tbody>{rows.map((row) => {
              const primary = Array.isArray(row.images) ? row.images.find((image: any) => image.id === row.primaryImageId) || row.images[0] : null;
              return (
                <tr key={row.id} className="border-b border-divider last:border-0">
                  <td className="p-3"><div className="flex items-center gap-3">{primary?.url ? <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-14 w-16 rounded-xl object-cover" /> : <div className="h-14 w-16 rounded-xl bg-surface-subtle" />}<div><p className="font-bold text-charcoal">{row.name}</p><p className="text-xs text-primary">/{row.slug}</p><p className="mt-1 max-w-[180px] truncate font-mono text-[10px] text-muted-foreground">{row.id}</p></div></div></td>
                  <td className="p-3"><ExperienceBadge value={row.experience} /></td>
                  <td className="p-3 text-xs"><p><b>Category:</b> {refName(row.category)}</p><p><b>Subcategory:</b> {refName(row.subCategory)}</p><p><b>Brand:</b> {refName(row.brand)}</p><p><b>Materials:</b> {Array.isArray(row.materials) ? row.materials.length : 0}</p><p><b>Industries:</b> {Array.isArray(row.industries) ? row.industries.length : 0}</p></td>
                  <td className="p-3 text-xs"><p>{Array.isArray(row.images) ? row.images.length : 0} images</p><p>Order {row.order ?? 99}</p></td>
                  <td className="p-3"><VisibilityBadge visible={row.isVisible !== false} /></td>
                  <td className="p-3 text-xs text-muted-foreground">{formatDate(row.updatedAt)}</td>
                  <td className="p-3"><TableActions row={row} navigate={navigate} remove={remove} /></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}

      {!loading && rows.length > 0 && (
        <nav className="mt-5 flex items-center justify-between rounded-2xl border border-divider bg-white px-4 py-3 text-sm" aria-label="Pagination">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="h-9 rounded-xl border border-divider px-3 font-semibold disabled:opacity-40">Previous</button>
          <span className="text-muted-foreground">Page <b className="text-charcoal">{page}</b> of <b className="text-charcoal">{pages}</b></span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((current) => current + 1)} className="h-9 rounded-xl border border-divider px-3 font-semibold disabled:opacity-40">Next</button>
        </nav>
      )}
    </div>
  );
}

function toOption(row: any): Option {
  return { id: String(row.id), name: String(row.name || row.slug || row.id), raw: row };
}

function Metric({ label, value, tone }: { label: string; value: number; tone: string }) {
  return <div className="overflow-hidden rounded-2xl border border-divider bg-white shadow-sm"><div className={`h-1 ${tone}`} /><div className="p-4"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold text-charcoal">{value}</p></div></div>;
}

function ExperienceBadge({ value }: { value: unknown }) {
  const machine = value === 'machine_components';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${machine ? 'bg-violet-100 text-violet-800' : 'bg-cyan-100 text-cyan-800'}`}>{machine ? 'Machine Components' : 'Semi-Finished'}</span>;
}

function VisibilityBadge({ visible }: { visible: boolean }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${visible ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{visible ? 'Visible' : 'Hidden'}</span>;
}

function ProductCard({ row, navigate, remove }: { row: any; navigate: ReturnType<typeof useNavigate>; remove: (row: any) => Promise<void> }) {
  const images = Array.isArray(row.images) ? row.images : [];
  const primary = images.find((image: any) => image.id === row.primaryImageId) || images.find((image: any) => image.isPrimary) || images[0];
  const materials = Array.isArray(row.materials) ? row.materials : [];
  const industries = Array.isArray(row.industries) ? row.industries : [];
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-divider bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      <button type="button" onClick={() => navigate(`/products/${row.id}`)} className="relative h-48 w-full overflow-hidden bg-surface-subtle">
        {primary?.url ? <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-[1.02]" /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground"><ImageIcon className="h-8 w-8" /><span className="text-xs font-semibold">No primary image</span></div>}
        <div className="absolute left-3 top-3"><ExperienceBadge value={row.experience} /></div>
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-charcoal shadow-sm">{images.length} image{images.length === 1 ? '' : 's'}</span>
      </button>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="truncate text-lg font-bold text-charcoal" title={row.name}>{row.name}</h2>
        <p className="mt-0.5 truncate text-xs font-semibold text-primary">/{row.slug}</p>
        <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">{row.id}</p>
        <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-divider pt-3 text-xs">
          <Info label="Category" value={refName(row.category)} />
          <Info label="Subcategory" value={refName(row.subCategory)} />
          <Info label="Brand" value={refName(row.brand)} />
          <Info label="Order" value={String(row.order ?? 99)} />
          <Info label="Materials" value={String(materials.length)} />
          <Info label="Industries" value={String(industries.length)} />
        </dl>
        <div className="mt-3 flex items-center justify-between border-t border-divider pt-3"><VisibilityBadge visible={row.isVisible !== false} /><span className="text-[10px] text-muted-foreground">Updated {formatDate(row.updatedAt)}</span></div>
        <TableActions row={row} navigate={navigate} remove={remove} />
      </div>
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl bg-surface-subtle p-2"><dt className="text-[10px] text-muted-foreground">{label}</dt><dd className="mt-0.5 truncate font-bold text-charcoal" title={value}>{value}</dd></div>;
}

function TableActions({ row, navigate, remove }: { row: any; navigate: ReturnType<typeof useNavigate>; remove: (row: any) => Promise<void> }) {
  return <div className="mt-4 flex items-center gap-1 border-t border-divider pt-3"><button type="button" onClick={() => navigate(`/products/${row.id}`)} className="inline-flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-bold text-primary hover:bg-primary/10"><Eye className="h-4 w-4" />View</button><button type="button" onClick={() => navigate(`/products/${row.id}/edit`)} className="inline-flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-bold text-primary hover:bg-primary/10"><Edit3 className="h-4 w-4" />Edit</button><button type="button" onClick={() => void remove(row)} className="ml-auto inline-flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" />Delete</button></div>;
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function referenceId(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const ref = value as { id?: string; _id?: string };
    return String(ref.id || ref._id || '');
  }
  return '';
}
