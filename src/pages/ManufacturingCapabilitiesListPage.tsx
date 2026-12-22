import React from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import { listAdminManufacturingCapabilities } from '../lib/adminManufacturingCapabilitiesApi';

export default function ManufacturingCapabilitiesListPage() {
  const [items, setItems] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    listAdminManufacturingCapabilities({ limit: 100 })
      .then((data) => mounted && setItems(data?.items || []))
      .catch((error) => console.error(error))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <PageContainer>
      <PageHeader eyebrow="Website Content" title="Manufacturing Capabilities" />
      <div className="mb-6">
        <Link to="/manufacturing-capabilities/new" className="btn rounded-2xl">
          New Capability
        </Link>
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="grid gap-4">
          {items.length === 0 && <div>No manufacturing capabilities</div>}
          {items.map((item) => (
            <div
              key={item._id}
              className="flex items-center justify-between rounded-3xl border border-border bg-card p-4"
            >
              <div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {item.status} • Order {item.displayOrder ?? 0} • {item.category || 'No category'}
                </p>
              </div>
              <Link to={`/manufacturing-capabilities/${item._id}/edit`}>Edit</Link>
            </div>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
