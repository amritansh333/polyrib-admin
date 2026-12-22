import React from 'react';
import PageHeader from '../../../components/PageHeader';
import PageContainer from '../../../components/PageContainer';
import DashboardCard from '../../../components/DashboardCard';
import Button from '../../../components/Button';
import { brochureApi } from '../services/brochureApi';
import type { Brochure } from '../types/brochure';

export default function BrochuresPage() {
  const [items, setItems] = React.useState<Brochure[]>([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [name, setName] = React.useState('');
  const [working, setWorking] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [selected, setSelected] = React.useState<Brochure | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editDescription, setEditDescription] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await brochureApi.list({ search, limit: 200 });
      setItems(Array.isArray(response) ? response : []);
      setError('');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load brochures.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    if (!name.trim() || !selectedFile) {
      setError('Name and PDF file are required.');
      return;
    }
    setWorking(true);
    setNotice('');
    setError('');
    try {
      await brochureApi.create(name.trim(), '', selectedFile);
      setName('');
      setSelectedFile(null);
      setNotice('Brochure created successfully.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to create brochure.');
    } finally {
      setWorking(false);
    }
  };

  const openDetails = async (item: Brochure) => {
    setError('');
    setNotice('');
    try {
      const detail = await brochureApi.get(item.id);
      setSelected(detail);
      setEditName(detail.name || '');
      setEditDescription(detail.description || '');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load brochure details.');
    }
  };

  const saveDetails = async () => {
    if (!selected) return;
    if (!editName.trim()) {
      setError('Brochure name is required.');
      return;
    }
    setWorking(true);
    setError('');
    try {
      const updated = await brochureApi.update(selected.id, {
        name: editName.trim(),
        description: editDescription.trim(),
      });
      setSelected({ ...updated, products: selected.products });
      setNotice('Brochure metadata updated.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to update brochure.');
    } finally {
      setWorking(false);
    }
  };

  const replace = async (id: string, file: File) => {
    setWorking(true);
    setError('');
    setNotice('');
    try {
      await brochureApi.replace(id, file);
      setNotice('Brochure PDF replaced successfully.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to replace brochure.');
    } finally {
      setWorking(false);
    }
  };

  const setStatus = async (item: Brochure) => {
    setWorking(true);
    setError('');
    try {
      await brochureApi.setStatus(item.id, !item.isActive);
      setNotice(item.isActive ? 'Brochure deactivated.' : 'Brochure activated.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to update brochure status.');
    } finally {
      setWorking(false);
    }
  };

  const remove = async (item: Brochure) => {
    if ((item.associatedProductCount ?? 0) > 0) return;
    setWorking(true);
    setError('');
    try {
      await brochureApi.remove(item.id);
      setNotice('Brochure deleted.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to delete brochure.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Brochures"
        description="Central brochure library"
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/brochures', label: 'Brochures' },
        ]}
      />
      <PageContainer>
        <DashboardCard title="Create Brochure">
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <input
              className="rounded-2xl border border-divider px-3 py-2"
              placeholder="Brochure name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
            />
            <Button
              type="button"
              onClick={() => void create()}
              disabled={working || !name.trim() || !selectedFile}
            >
              Upload Brochure
            </Button>
          </div>
        </DashboardCard>
        {notice && <p className="mt-4 text-green-700">{notice}</p>}
        {error && <p className="mt-4 text-red-600">{error}</p>}
        {selected && (
          <DashboardCard title={`Edit ${selected.name}`} className="mt-6">
            <div className="grid gap-3 md:grid-cols-2">
              <input
                className="rounded-2xl border border-divider px-3 py-2"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                placeholder="Brochure name"
              />
              <input
                className="rounded-2xl border border-divider px-3 py-2"
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                placeholder="Description"
              />
            </div>
            <div className="mt-4">
              <Button
                type="button"
                onClick={() => void saveDetails()}
                disabled={working || !editName.trim()}
              >
                Save Details
              </Button>
            </div>
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Associated Products
              </p>
              {selected.products?.length ? (
                <ul className="list-disc pl-5">
                  {selected.products.map((product) => (
                    <li key={product._id}>
                      {product.name} ({product.slug})
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No products are assigned.</p>
              )}
            </div>
          </DashboardCard>
        )}
        <DashboardCard title="Brochure Library" className="mt-6">
          <input
            className="mb-4 w-full rounded-2xl border border-divider px-3 py-2"
            placeholder="Search brochures"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {loading ? (
            <p>Loading...</p>
          ) : error ? (
            <p className="text-red-600">{error}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th className="p-2">Name</th>
                    <th className="p-2">Filename</th>
                    <th className="p-2">Products</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-t border-divider">
                      <td className="p-2">{item.name}</td>
                      <td className="p-2">{item.originalFilename || '-'}</td>
                      <td className="p-2">{item.associatedProductCount ?? 0}</td>
                      <td className="p-2">{item.isActive ? 'Active' : 'Inactive'}</td>
                      <td className="p-2">
                        <label className="mr-2 cursor-pointer text-primary">
                          Replace
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void replace(item.id, file);
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          className="mr-2 text-primary"
                          onClick={() => void openDetails(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="mr-2 text-primary"
                          onClick={() => void setStatus(item)}
                          disabled={working}
                        >
                          {item.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          className="text-red-600"
                          onClick={() => void remove(item)}
                          disabled={working || (item.associatedProductCount ?? 0) > 0}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardCard>
      </PageContainer>
    </>
  );
}
