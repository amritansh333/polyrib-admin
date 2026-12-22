import React from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import DashboardCard from '../components/DashboardCard';
import Button from '../components/Button';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import EntityImageGallery from '../components/EntityImageGallery';
import useResourceItem from '../hooks/useResourceItem';
import { useToast } from '../providers/ToastProvider';
import { uploadService } from '../services/uploadService';

type Detail = { product: { name: string; use: string[]; path: string } };
type Material = { name: string; path: string };

const emptySeo = {
  metaTitle: '',
  metaDescription: '',
  keywords: [] as string[],
  canonicalPath: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: '',
  twitterDescription: '',
  twitterImage: '',
};

export default function IndustryFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { item, loading, error, save } = useResourceItem(
    'industries',
    mode === 'edit' ? id : undefined
  );
  const [values, setValues] = React.useState<any>({
    name: '',
    title: '',
    slug: '',
    subtitle: '',
    intro: '',
    description: '',
    capabilities: [] as string[],
    standards: [] as string[],
    details: [] as Detail[],
    materials: [] as Material[],
    order: 0,
    path: '',
    seo: emptySeo,
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [pendingImages, setPendingImages] = React.useState<File[]>([]);

  React.useEffect(() => {
    if (!item) return;
    setValues({
      name: item.name ?? '',
      title: item.title ?? item.name ?? '',
      slug: item.slug ?? '',
      subtitle: (item as any).subtitle ?? '',
      intro: (item as any).intro ?? '',
      description: item.description ?? '',
      capabilities: Array.isArray((item as any).capabilities) ? (item as any).capabilities : [],
      standards: Array.isArray((item as any).standards) ? (item as any).standards : [],
      details: Array.isArray((item as any).details) ? (item as any).details : [],
      materials: Array.isArray((item as any).materials) ? (item as any).materials : [],
      order: (item as any).order ?? 0,
      path: (item as any).path ?? '',
      seo: { ...emptySeo, ...(item.seo ?? {}) },
    });
  }, [item]);

  const update = (path: string, value: any) => {
    setValues((current: any) => {
      const next = { ...current };
      const parts = path.split('.');
      let target: any = next;
      for (let i = 0; i < parts.length - 1; i++) {
        target[parts[i]] = Array.isArray(target[parts[i]])
          ? [...target[parts[i]]]
          : { ...(target[parts[i]] ?? {}) };
        target = target[parts[i]];
      }
      target[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = String(values.name || '').trim();
    const slug = String(values.slug || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = 'Industry name is required.';
    if (!slug) nextErrors.slug = 'Slug is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const payload: any = {
        id: item?.id,
        name,
        title: String(values.title || name).trim(),
        slug,
        subtitle: String(values.subtitle || '').trim(),
        intro: String(values.intro || '').trim(),
        description: String(values.description || '').trim(),
        capabilities: values.capabilities,
        standards: values.standards,
        details: values.details,
        materials: values.materials,
        order: Number(values.order || 0),
        path: String(values.path || '').trim() || `/industries/${slug}`,
        seo: values.seo,
      };
      const saved = await save(payload);
      if (mode === 'create' && pendingImages.length && saved?.id) {
        await uploadService.uploadEntityImages('industries', String(saved.id), pendingImages);
      }
      toast.push('Industry saved successfully.', 'success');
      navigate('/industries');
    } catch (err: any) {
      const message = err?.message || 'Unable to save industry.';
      setErrors({ submit: message });
      toast.push(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderStringArray = (key: 'capabilities' | 'standards', label: string) => (
    <div className="md:col-span-2">
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </label>
        <Button
          type="button"
          variant="outline"
          onClick={() => setValues((c: any) => ({ ...c, [key]: [...c[key], ''] }))}
        >
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>
      <div className="space-y-2">
        {values[key].map((value: string, index: number) => (
          <div key={index} className="flex gap-2">
            <input
              className="block w-full rounded-2xl border border-divider px-3 py-2"
              value={value}
              onChange={(e) =>
                setValues((c: any) => ({
                  ...c,
                  [key]: c[key].map((v: string, i: number) => (i === index ? e.target.value : v)),
                }))
              }
            />
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setValues((c: any) => ({
                  ...c,
                  [key]: c[key].filter((_: string, i: number) => i !== index),
                }))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );

  if (loading)
    return (
      <>
        <PageHeader eyebrow="Catalog" title="Industry" />
        <PageContainer>
          <LoadingSkeleton className="h-64 w-full" />
        </PageContainer>
      </>
    );
  if (mode === 'edit' && (error || !item))
    return (
      <>
        <PageHeader eyebrow="Catalog" title="Industry" />
        <PageContainer>
          <EmptyState
            title="Industry unavailable"
            description={error ?? 'This industry cannot be edited.'}
          />
        </PageContainer>
      </>
    );

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title={mode === 'create' ? 'New Industry' : `Edit ${item?.name ?? 'Industry'}`}
        description="Maintain industry taxonomy, products, materials, SEO, and imagery."
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/industries', label: 'Industries' },
        ]}
      />
      <PageContainer>
        {(mode === 'edit' || mode === 'create') && (
          <DashboardCard title="Image Gallery">
            <EntityImageGallery
              entity="industries"
              entityId={mode === 'edit' ? item?.id : undefined}
              images={mode === 'edit' ? (item?.images ?? []) : []}
              primaryImageId={mode === 'edit' ? (item?.primaryImageId ?? null) : null}
              onPendingFiles={setPendingImages}
            />
          </DashboardCard>
        )}
        <DashboardCard title="Industry Details">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              {[
                ['name', 'Name', 'text'],
                ['title', 'Title', 'text'],
                ['slug', 'Slug', 'text'],
                ['subtitle', 'Subtitle', 'text'],
                ['order', 'Order', 'number'],
                ['path', 'Canonical Path', 'text'],
              ].map(([key, label, type]) => (
                <div key={key}>
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {label}
                  </label>
                  <input
                    type={type}
                    className="mt-1 block w-full rounded-2xl border border-divider px-3 py-2"
                    value={values[key] ?? ''}
                    onChange={(e) =>
                      update(key, type === 'number' ? Number(e.target.value) : e.target.value)
                    }
                  />
                  {errors[key] && (
                    <p className="mt-1 text-xs font-semibold text-red-600">{errors[key]}</p>
                  )}
                </div>
              ))}
              {[
                ['intro', 'Intro'],
                ['description', 'Description'],
              ].map(([key, label]) => (
                <div className="md:col-span-2" key={key}>
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {label}
                  </label>
                  <textarea
                    rows={4}
                    className="mt-1 block w-full rounded-2xl border border-divider px-3 py-2"
                    value={values[key]}
                    onChange={(e) => update(key, e.target.value)}
                  />
                </div>
              ))}
              {renderStringArray('capabilities', 'Capabilities')}
              {renderStringArray('standards', 'Standards')}

              <div className="md:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Industry Details / Associated Products
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setValues((c: any) => ({
                        ...c,
                        details: [...c.details, { product: { name: '', use: [], path: '' } }],
                      }))
                    }
                  >
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>
                {values.details.map((detail: Detail, index: number) => (
                  <div
                    key={index}
                    className="mb-3 grid gap-2 rounded-2xl border border-divider p-3 md:grid-cols-3"
                  >
                    <input
                      className="rounded-2xl border border-divider px-3 py-2"
                      placeholder="Product name"
                      value={detail.product.name}
                      onChange={(e) =>
                        setValues((c: any) => ({
                          ...c,
                          details: c.details.map((d: Detail, i: number) =>
                            i === index ? { product: { ...d.product, name: e.target.value } } : d
                          ),
                        }))
                      }
                    />
                    <input
                      className="rounded-2xl border border-divider px-3 py-2"
                      placeholder="Uses (comma separated)"
                      value={detail.product.use.join(', ')}
                      onChange={(e) =>
                        setValues((c: any) => ({
                          ...c,
                          details: c.details.map((d: Detail, i: number) =>
                            i === index
                              ? {
                                  product: {
                                    ...d.product,
                                    use: e.target.value
                                      .split(',')
                                      .map((v) => v.trim())
                                      .filter(Boolean),
                                  },
                                }
                              : d
                          ),
                        }))
                      }
                    />
                    <div className="flex gap-2">
                      <input
                        className="min-w-0 flex-1 rounded-2xl border border-divider px-3 py-2"
                        placeholder="Product path"
                        value={detail.product.path}
                        onChange={(e) =>
                          setValues((c: any) => ({
                            ...c,
                            details: c.details.map((d: Detail, i: number) =>
                              i === index ? { product: { ...d.product, path: e.target.value } } : d
                            ),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setValues((c: any) => ({
                            ...c,
                            details: c.details.filter((_: Detail, i: number) => i !== index),
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="md:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Materials
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setValues((c: any) => ({
                        ...c,
                        materials: [...c.materials, { name: '', path: '' }],
                      }))
                    }
                  >
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>
                {values.materials.map((material: Material, index: number) => (
                  <div key={index} className="mb-2 flex gap-2">
                    <input
                      className="flex-1 rounded-2xl border border-divider px-3 py-2"
                      placeholder="Material name"
                      value={material.name}
                      onChange={(e) =>
                        setValues((c: any) => ({
                          ...c,
                          materials: c.materials.map((m: Material, i: number) =>
                            i === index ? { ...m, name: e.target.value } : m
                          ),
                        }))
                      }
                    />
                    <input
                      className="flex-1 rounded-2xl border border-divider px-3 py-2"
                      placeholder="Material path"
                      value={material.path}
                      onChange={(e) =>
                        setValues((c: any) => ({
                          ...c,
                          materials: c.materials.map((m: Material, i: number) =>
                            i === index ? { ...m, path: e.target.value } : m
                          ),
                        }))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setValues((c: any) => ({
                          ...c,
                          materials: c.materials.filter((_: Material, i: number) => i !== index),
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="md:col-span-2 grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <h3 className="font-semibold">SEO and Social Metadata</h3>
                </div>
                {[
                  ['metaTitle', 'Meta Title', 'text'],
                  ['metaDescription', 'Meta Description', 'textarea'],
                  ['canonicalPath', 'Canonical Path', 'text'],
                  ['keywords', 'Keywords (comma separated)', 'text'],
                  ['ogTitle', 'Open Graph Title', 'text'],
                  ['ogDescription', 'Open Graph Description', 'textarea'],
                  ['ogImage', 'Open Graph Image', 'text'],
                  ['ogType', 'Open Graph Type', 'text'],
                  ['twitterCard', 'Twitter Card', 'text'],
                  ['twitterTitle', 'Twitter Title', 'text'],
                  ['twitterDescription', 'Twitter Description', 'textarea'],
                  ['twitterImage', 'Twitter Image', 'text'],
                ].map(([key, label, type]) => (
                  <div key={key} className={type === 'textarea' ? 'md:col-span-2' : ''}>
                    <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      {label}
                    </label>
                    {type === 'textarea' ? (
                      <textarea
                        rows={3}
                        className="mt-1 block w-full rounded-2xl border border-divider px-3 py-2"
                        value={String(key === 'keywords' ? '' : (values.seo[key] ?? ''))}
                        onChange={(e) => update(`seo.${key}`, e.target.value)}
                      />
                    ) : (
                      <input
                        className="mt-1 block w-full rounded-2xl border border-divider px-3 py-2"
                        value={
                          key === 'keywords'
                            ? (values.seo.keywords || []).join(', ')
                            : String(values.seo[key] ?? '')
                        }
                        onChange={(e) =>
                          update(
                            `seo.${key}`,
                            key === 'keywords'
                              ? e.target.value
                                  .split(',')
                                  .map((v) => v.trim())
                                  .filter(Boolean)
                              : e.target.value
                          )
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
            {errors.submit && <p className="text-sm font-semibold text-red-600">{errors.submit}</p>}
            <div className="flex justify-end gap-3 border-t border-divider pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/industries')}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <Save /> {saving ? 'Saving...' : 'Save Industry'}
              </Button>
            </div>
          </form>
        </DashboardCard>
      </PageContainer>
    </>
  );
}
