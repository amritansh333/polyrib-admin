import React from 'react';
import { Edit3, Eye, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

export default function BrandListPage() {
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const [rows, setRows] = React.useState<any[]>([]);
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
      const result = await repository.list('brands', { query, page, pageSize: 12, experience } as any);
      setRows(result.rows);
      setPages(result.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load brands.');
    } finally {
      setLoading(false);
    }
  }, [repository, query, page, experience]);
  React.useEffect(() => { void load(); }, [load]);

  const remove = async (row: any) => {
    if (!window.confirm(`Delete brand "${row.name}"?`)) return;
    try {
      await repository.delete('brands', [row.id]);
      toast.push('Brand deleted.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete brand.', 'error');
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Brand Portfolio</p><h1 className="mt-1 text-2xl font-bold text-charcoal">Brands</h1></div>
        <button className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate('/brands/new')}><Plus className="h-4 w-4" /> New Brand</button>
      </div>
      <div className="grid gap-3 rounded-3xl border border-divider bg-white p-3 md:grid-cols-[1fr_220px_auto]">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search brands..." className="rounded-2xl border border-divider px-3 py-2 text-sm" />
        <select value={experience} onChange={(e) => { setExperience(e.target.value); setPage(1); }} className="rounded-2xl border border-divider px-3 py-2 text-sm"><option value="all">All experiences</option><option value="semi_finished">Semi Finished</option><option value="machine_components">Machine Components</option></select>
        <button className="inline-flex items-center justify-center gap-2 rounded-2xl border border-divider px-3 py-2 text-sm" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>
      {loading && <div className="rounded-3xl border border-divider bg-white p-8 text-sm text-muted-foreground">Loading brands...</div>}
      {error && <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {!loading && !error && rows.length === 0 && <div className="rounded-3xl border border-divider bg-white p-10 text-center text-sm text-muted-foreground">No brands found.</div>}
      {!loading && rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((row) => {
            const primary = row.images?.find((image: any) => image.id === row.primaryImageId) ?? row.images?.[0];
            return (
              <article key={row.id} className="overflow-hidden rounded-3xl border border-divider bg-white">
                {primary?.url ? <img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || row.name} className="h-36 w-full object-contain p-3" /> : <div className="flex h-36 items-center justify-center bg-surface-subtle text-sm text-muted-foreground">No logo</div>}
                <div className="p-4">
                  <h2 className="font-bold text-charcoal">{row.name}</h2><p className="text-xs text-muted-foreground">/{row.slug}</p>
                  <p className="mt-3 line-clamp-2 min-h-10 text-sm text-charcoal-light">{row.description || 'No description'}</p>
                  <div className="mt-3 flex items-center gap-2 text-xs"><span className="rounded-full bg-surface-subtle px-2 py-1">Order {row.order ?? 99}</span><span className="rounded-full bg-surface-subtle px-2 py-1">{row.experience === 'machine_components' ? 'Machine' : 'Semi Finished'}</span></div>
                  <div className="mt-4 flex gap-3 border-t border-divider pt-3"><button className="text-primary" onClick={() => navigate(`/brands/${row.id}`)}><Eye className="mr-1 inline h-4 w-4" />View</button><button className="text-primary" onClick={() => navigate(`/brands/${row.id}/edit`)}><Edit3 className="mr-1 inline h-4 w-4" />Edit</button><button className="ml-auto text-red-600" onClick={() => void remove(row)}><Trash2 className="mr-1 inline h-4 w-4" />Delete</button></div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="flex items-center justify-between text-sm"><button className="rounded-2xl border border-divider px-3 py-2 disabled:opacity-50" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="rounded-2xl border border-divider px-3 py-2 disabled:opacity-50" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button></div>
    </div>
  );
}
