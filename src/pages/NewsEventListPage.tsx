import React from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import { listAdminNewsEvents } from '../lib/adminNewsEventsApi';

export default function NewsEventListPage() {
  const [items, setItems] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const data = await listAdminNewsEvents({ page: 1, limit: 100 });
        if (!mounted) return;
        // data may be { items, meta } or raw rows depending on backend shape
        const rows = Array.isArray(data.items ? data.items : data) ? data.items || data : [];
        setItems(rows);
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <PageContainer>
      <PageHeader eyebrow="Website Content" title="News & Events" />

      <div className="mb-6">
        <Link to="/news-events/new" className="btn">
          New Item
        </Link>
      </div>

      <div>
        {loading && <div>Loading...</div>}
        {!loading && items.length === 0 && <div>No items</div>}
        <div className="grid grid-cols-1 gap-4">
          {items.map((it: any) => (
            <div key={it._id || it.id || it.slug} className="border border-border bg-card p-4">
              <div className="flex justify-between">
                <div>
                  <h3 className="font-semibold">{it.title || it.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {it.type} • {it.status}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/news-events/${it._id || it.id}`}>View</Link>
                  <Link to={`/news-events/${it._id || it.id}/edit`}>Edit</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
