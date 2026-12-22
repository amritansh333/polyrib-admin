import React from 'react';
import { Edit3, Eye, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

export default function ProductListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<any[]>([]);
  const [options, setOptions] = React.useState<{ categories: any[]; subcategories: any[]; brands: any[]; materials: any[]; industries: any[] }>({ categories: [], subcategories: [], brands: [], materials: [], industries: [] });
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [subCategory, setSubCategory] = React.useState('all');
  const [brand, setBrand] = React.useState('all');
  const [material, setMaterial] = React.useState('all');
  const [industry, setIndustry] = React.useState('all');
  const [experience, setExperience] = React.useState('all');
  const [isVisible, setIsVisible] = React.useState('all');
  const [sort, setSort] = React.useState('order:asc');
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    Promise.all([
      repository.list('categories', { pageSize: 200 }),
      repository.list('subcategories', { pageSize: 200 }),
      repository.list('brands', { pageSize: 200 }),
      repository.list('materials', { pageSize: 200 }),
      repository.list('industries', { pageSize: 200 }),
    ]).then(([categories, subcategories, brands, materials, industries]) => {
      setOptions({ categories: categories.rows, subcategories: subcategories.rows, brands: brands.rows, materials: materials.rows, industries: industries.rows });
    }).catch(() => setOptions({ categories: [], subcategories: [], brands: [], materials: [], industries: [] }));
  }, [repository]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await repository.list('products', {
        query,
        page,
        pageSize: 12,
        category,
        subCategory,
        brand,
        material,
        industry,
        experience,
        isVisible,
        sortKey: sort.split(':')[0],
        sortDirection: sort.split(':')[1],
      } as any);
      setRows(result.rows);
      setPages(result.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, category, subCategory, brand, material, industry, experience, isVisible, sort]);
  React.useEffect(() => { void load(); }, [load]);

  React.useEffect(() => {
    if (category !== 'all') setSubCategory('all');
  }, [category]);

  const availableSubcategories = category === 'all'
    ? options.subcategories
    : options.subcategories.filter((row) => {
        const parent = typeof row.category === 'object' ? row.category.id || row.category._id : row.category;
        return String(parent) === String(category);
      });

  const remove = async (row: any) => {
    if (!window.confirm(`Delete product "${row.name}"?`)) return;
    try {
      await repository.delete('products', [row.id]);
      toast.push('Product deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    }
  };

  const refName = (value: any) => typeof value === 'object' ? value?.name || value?.slug || '-' : value || '-';

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Catalog</p><h1 className="mt-1 text-2xl font-bold text-charcoal">Products</h1></div><button className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate('/products/new')}><Plus className="h-4 w-4" /> New Product</button></div>
      <div className="grid gap-3 rounded-3xl border border-divider bg-white p-3 lg:grid-cols-4">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search products..." className="rounded-2xl border border-divider px-3 py-2 text-sm" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All categories</option>{options.categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select>
        <select value={subCategory} onChange={(e) => { setSubCategory(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All subcategories</option>{availableSubcategories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select>
        <select value={brand} onChange={(e) => { setBrand(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All brands</option>{options.brands.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select>
        <select value={material} onChange={(e) => { setMaterial(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All materials</option>{options.materials.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select>
        <select value={industry} onChange={(e) => { setIndustry(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All industries</option>{options.industries.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select>
        <select value={experience} onChange={(e) => { setExperience(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All experiences</option><option value="semi_finished">Semi Finished</option><option value="machine_components">Machine Components</option></select>
        <select value={isVisible} onChange={(e) => { setIsVisible(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All visibility</option><option value="true">Visible</option><option value="false">Hidden</option></select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="order:asc">Order ascending</option><option value="order:desc">Order descending</option><option value="name:asc">Name A-Z</option><option value="name:desc">Name Z-A</option><option value="createdAt:desc">Newest</option></select>
        <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-divider px-3 py-2 text-sm" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>
      {loading && <div className="rounded-3xl border border-divider bg-white p-8 text-sm text-muted-foreground">Loading products...</div>}
      {error && <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {!loading && !error && rows.length === 0 && <div className="rounded-3xl border border-divider bg-white p-10 text-center text-sm text-muted-foreground">No products found.</div>}
      {!loading && rows.length > 0 && (
        <div className="overflow-x-auto rounded-3xl border border-divider bg-white">
          <table className="min-w-[960px] w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-subtle text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="rounded-tl-3xl p-3">Product</th><th className="p-3">Brand</th><th className="p-3">Category</th><th className="p-3">Subcategory</th><th className="p-3">Info</th><th className="p-3">Status</th><th className="rounded-tr-3xl p-3">Actions</th></tr></thead>
            <tbody>{rows.map((row) => {
              const primary = row.images?.find((image: any) => image.id === row.primaryImageId) ?? row.images?.[0];
              return (
                <tr key={row.id} className="border-b border-divider last:border-0">
                  <td className="p-3"><div className="flex items-center gap-3">{primary?.url ? <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-14 w-20 rounded-2xl object-cover" /> : <div className="h-14 w-20 rounded-2xl bg-surface-subtle" />}<div><p className="font-bold text-charcoal">{row.name}</p><p className="text-xs text-muted-foreground">/{row.slug}</p></div></div></td>
                  <td className="p-3">{refName(row.brand)}</td><td className="p-3">{refName(row.category)}</td><td className="p-3">{refName(row.subCategory)}</td>
                  <td className="p-3 text-xs"><p>Order {row.order ?? 99}</p><p>{row.images?.length ?? 0} images</p><p>{row.materials?.length ?? 0} materials</p><p>{row.industries?.length ?? 0} industries</p><p>{row.hasBrochure || row.brochureId ? 'Brochure available' : 'No brochure'}</p></td>
                  <td className="p-3"><span className="rounded-full bg-surface-subtle px-2 py-1 text-xs">{row.isVisible === false ? 'Hidden' : 'Visible'}</span></td>
                  <td className="p-3"><div className="flex gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10" onClick={() => navigate(`/products/${row.id}`)} title="View"><Eye className="h-4 w-4" /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10" onClick={() => navigate(`/products/${row.id}/edit`)} title="Edit"><Edit3 className="h-4 w-4" /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-600 transition-colors hover:bg-red-500/10" onClick={() => void remove(row)} title="Delete"><Trash2 className="h-4 w-4" /></button></div></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between text-sm"><button className="rounded-2xl border border-divider px-3 py-2 disabled:opacity-50" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="rounded-2xl border border-divider px-3 py-2 disabled:opacity-50" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button></div>
    </div>
  );
}
