import React from 'react';
import { Edit3, Eye, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

type Row = any;

export default function SubcategoryListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<Row[]>([]);
  const [categories, setCategories] = React.useState<Array<{ id: string; name: string }>>([]);
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [experience, setExperience] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    void repository.list('categories', { pageSize: 200 }).then((result) =>
      setCategories(result.rows.map((row) => ({ id: row.id, name: row.name || row.slug || row.id })))
    ).catch(() => setCategories([]));
  }, [repository]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await repository.list('subcategories', {
        query,
        page,
        pageSize: 12,
        category,
        experience,
      } as any);
      setRows(result.rows);
      setPages(result.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load subcategories.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, category, experience]);
  React.useEffect(() => { void load(); }, [load]);

  const remove = async (row: Row) => {
    if (!window.confirm(`Delete subcategory "${row.name}"?`)) return;
    try {
      await repository.delete('subcategories', [row.id]);
      toast.push('Subcategory deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete subcategory.', 'error');
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Catalog</p><h1 className="mt-1 text-2xl font-bold text-charcoal">Subcategories</h1></div>
        <button className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate('/subcategories/new')}><Plus className="h-4 w-4" /> New Subcategory</button>
      </div>
      <div className="grid gap-3 rounded-3xl border border-divider bg-white p-3 md:grid-cols-[1fr_220px_220px_auto]">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search subcategories..." className="rounded-2xl border border-divider px-3 py-2 text-sm" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All categories</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <select value={experience} onChange={(e) => { setExperience(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All experiences</option><option value="semi_finished">Semi Finished</option><option value="machine_components">Machine Components</option></select>
        <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-divider px-3 py-2 text-sm" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>
      {loading && <div className="rounded-3xl border border-divider bg-white p-8 text-sm text-muted-foreground">Loading subcategories...</div>}
      {error && <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {!loading && !error && rows.length === 0 && <div className="rounded-3xl border border-divider bg-white p-10 text-center text-sm text-muted-foreground">No subcategories found.</div>}
      {!loading && rows.length > 0 && (
        <div className="overflow-x-auto rounded-3xl border border-divider bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-subtle text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="rounded-tl-3xl p-3">Subcategory</th><th className="p-3">Category</th><th className="p-3">Experience</th><th className="p-3">Order</th><th className="p-3">Updated</th><th className="rounded-tr-3xl p-3">Actions</th></tr></thead>
            <tbody>{rows.map((row) => {
              const primary = row.images?.find((image: any) => image.id === row.primaryImageId) ?? row.images?.[0];
              const categoryName = typeof row.category === 'object' ? row.categoryName || row.category.name : categories.find((item) => item.id === row.category)?.name;
              return (
                <tr key={row.id} className="border-b border-divider last:border-0">
                  <td className="p-3"><div className="flex items-center gap-3">{primary?.url ? <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-12 w-16 rounded-2xl object-cover" /> : <div className="h-12 w-16 rounded-2xl bg-surface-subtle" />}<div><p className="font-bold text-charcoal">{row.name}</p><p className="text-xs text-muted-foreground">/{row.slug}</p></div></div></td>
                  <td className="p-3">{categoryName || '-'}</td><td className="p-3">{row.experience === 'machine_components' ? 'Machine Components' : 'Semi Finished'}</td><td className="p-3">{row.order ?? '-'}</td><td className="p-3">{row.updatedAt ? new Date(row.updatedAt).toLocaleDateString() : '-'}</td>
                  <td className="p-3"><div className="flex gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10" onClick={() => navigate(`/subcategories/${row.id}`)} title="View"><Eye className="h-4 w-4" /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10" onClick={() => navigate(`/subcategories/${row.id}/edit`)} title="Edit"><Edit3 className="h-4 w-4" /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-600 transition-colors hover:bg-red-500/10" onClick={() => void remove(row)} title="Delete"><Trash2 className="h-4 w-4" /></button></div></td>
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
