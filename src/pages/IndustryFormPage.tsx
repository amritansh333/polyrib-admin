import React from 'react';
import { ArrowLeft, Plus, Save, Trash2, Upload, ArrowUp, ArrowDown, Building2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useToast } from '../providers/ToastProvider';
import { uploadService } from '../services/uploadService';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { EntityImage } from '../types/admin';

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

type PendingImage = { file: File; alt: string; isPrimary: boolean };

export default function IndustryFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { item, loading, error, save } = useResourceItem('industries', mode === 'edit' ? id : undefined);
  const [values, setValues] = React.useState<any>({
    name: '', title: '', slug: '', subtitle: '', intro: '', description: '',
    capabilities: [] as string[], standards: [] as string[],
    details: [] as Detail[], materials: [] as Material[],
    order: 0, path: '', seo: { ...emptySeo },
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [gallery, setGallery] = React.useState<EntityImage[]>([]);
  const [primaryImageId, setPrimaryImageId] = React.useState<string | null>(null);
  const [pendingImages, setPendingImages] = React.useState<PendingImage[]>([]);
  const [imageBusy, setImageBusy] = React.useState(false);

  React.useEffect(() => {
    if (!item) return;
    setValues({
      name: item.name ?? '',
      title: (item as any).title ?? item.name ?? '',
      slug: (item as any).slug ?? '',
      subtitle: (item as any).subtitle ?? '',
      intro: (item as any).intro ?? '',
      description: item.description ?? '',
      capabilities: Array.isArray((item as any).capabilities) ? [...(item as any).capabilities] : [],
      standards: Array.isArray((item as any).standards) ? [...(item as any).standards] : [],
      details: Array.isArray((item as any).details)
        ? (item as any).details.map((detail: any) => ({
            product: {
              name: detail?.product?.name ?? '',
              use: Array.isArray(detail?.product?.use) ? [...detail.product.use] : [],
              path: detail?.product?.path ?? '',
            },
          }))
        : [],
      materials: Array.isArray((item as any).materials)
        ? (item as any).materials.map((material: any) => ({ name: material?.name ?? '', path: material?.path ?? '' }))
        : [],
      order: (item as any).order ?? 0,
      path: (item as any).path ?? '',
      seo: { ...emptySeo, ...(item.seo ?? {}) },
    });
    setGallery(Array.isArray((item as any).images) ? (item as any).images : []);
    setPrimaryImageId((item as any).primaryImageId ?? null);
  }, [item]);

  React.useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const markDirty = () => setDirty(true);
  const update = (path: string, value: any) => {
    markDirty();
    setValues((current: any) => {
      const next = structuredClone(current);
      const parts = path.split('.');
      let target = next;
      for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
      target[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const moveArrayItem = (key: 'capabilities' | 'standards', index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= values[key].length) return;
    setValues((current: any) => {
      const next = [...current[key]];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, [key]: next };
    });
    markDirty();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = String(values.name || '').trim();
    const generatedSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const slug = String(values.slug || generatedSlug).trim().toLowerCase();
    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = 'Industry name is required.';
    if (!slug) nextErrors.slug = 'Slug is required.';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) nextErrors.slug = 'Use lowercase letters, numbers, and hyphen separators.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const payload = {
        id: item?.id,
        name,
        title: String(values.title || name).trim(),
        slug,
        subtitle: String(values.subtitle || '').trim(),
        intro: String(values.intro || '').trim(),
        description: String(values.description || '').trim(),
        capabilities: values.capabilities.map((value: string) => value.trim()).filter(Boolean),
        standards: values.standards.map((value: string) => value.trim()).filter(Boolean),
        details: values.details
          .map((detail: Detail) => ({
            product: {
              name: detail.product.name.trim(),
              use: detail.product.use.map((value) => value.trim()).filter(Boolean),
              path: detail.product.path.trim(),
            },
          }))
          .filter((detail: Detail) => detail.product.name),
        materials: values.materials
          .map((material: Material) => ({ name: material.name.trim(), path: material.path.trim() }))
          .filter((material: Material) => material.name),
        order: Number.isFinite(Number(values.order)) ? Number(values.order) : 0,
        path: String(values.path || '').trim() || `/industries/${slug}`,
        seo: {
          ...emptySeo,
          ...values.seo,
          keywords: (values.seo.keywords || []).map((value: string) => value.trim()).filter(Boolean),
        },
      };
      const saved = await save(payload as any);
      if (mode === 'create' && pendingImages.length && saved?.id) {
        const result = await uploadService.uploadEntityImages(
          'industries',
          String(saved.id),
          pendingImages.map((pending) => pending.file),
        );
        let primaryId = result.primaryImageId;
        for (let index = 0; index < result.images.length; index++) {
          const pending = pendingImages[index];
          if (!pending) continue;
          if (pending.alt) {
            await uploadService.updateEntityImageAlt('industries', String(saved.id), result.images[index].id, pending.alt);
          }
          if (pending.isPrimary) primaryId = result.images[index].id;
        }
        if (primaryId) {
          await uploadService.setEntityPrimaryImage('industries', String(saved.id), primaryId);
        }
      }
      toast.push(mode === 'create' ? 'Industry created successfully.' : 'Industry updated successfully.', 'success');
      setDirty(false);
      navigate('/industries');
    } catch (error: any) {
      const message = error?.message || 'Unable to save industry.';
      setErrors({ submit: message });
      toast.push(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const uploadPending = (files: File[]) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    const valid = files.filter((file) => allowed.includes(file.type));
    if (valid.length !== files.length) toast.push('Only JPG, PNG, and WebP images are supported.', 'error');
    setPendingImages((current) => [
      ...current,
      ...valid.map((file, index) => ({ file, alt: '', isPrimary: current.length === 0 && index === 0 })),
    ]);
    if (valid.length) markDirty();
  };

  const editPendingPrimary = (index: number) => {
    setPendingImages((current) => current.map((image, imageIndex) => ({ ...image, isPrimary: imageIndex === index })));
    markDirty();
  };

  const removePending = (index: number) => {
    setPendingImages((current) => {
      const next = current.filter((_, imageIndex) => imageIndex !== index);
      if (current[index]?.isPrimary && next.length) next[0].isPrimary = true;
      return next;
    });
    markDirty();
  };

  const uploadExisting = async (files: File[]) => {
    if (!id) return;
    setImageBusy(true);
    try {
      const result = await uploadService.uploadEntityImages('industries', id, files);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      toast.push('Images uploaded.', 'success');
      markDirty();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to upload images.', 'error');
    } finally {
      setImageBusy(false);
    }
  };

  const deleteExisting = async (imageId: string) => {
    if (!id || !window.confirm('Delete this industry image?')) return;
    setImageBusy(true);
    try {
      const result = await uploadService.deleteEntityImage('industries', id, imageId);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      toast.push('Image deleted.', 'success');
      markDirty();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to delete image.', 'error');
    } finally {
      setImageBusy(false);
    }
  };

  const setExistingPrimary = async (imageId: string) => {
    if (!id) return;
    setImageBusy(true);
    try {
      const result = await uploadService.setEntityPrimaryImage('industries', id, imageId);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      markDirty();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to set primary image.', 'error');
    } finally {
      setImageBusy(false);
    }
  };

  const reorderExisting = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (!id || target < 0 || target >= gallery.length) return;
    const reordered = [...gallery];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setImageBusy(true);
    try {
      const result = await uploadService.reorderEntityImages('industries', id, reordered.map((image) => image.id));
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      markDirty();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to reorder images.', 'error');
    } finally {
      setImageBusy(false);
    }
  };

  const updateAlt = async (imageId: string, alt: string) => {
    if (!id) return;
    try {
      const result = await uploadService.updateEntityImageAlt('industries', id, imageId, alt);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (error: any) {
      toast.push(error?.message || 'Unable to update alt text.', 'error');
    }
  };

  if (loading) return <FormState title={mode === 'create' ? 'New Industry' : 'Edit Industry'} detail="Loading industry..." />;
  if (mode === 'edit' && (error || !item)) return <FormState title="Industry unavailable" detail={error || 'This industry cannot be edited.'} />;

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span>Admin</span><span>/</span><button type="button" onClick={() => navigate('/industries')} className="hover:text-primary">Industries</button><span>/</span><span className="text-primary">{mode === 'create' ? 'New Industry' : 'Edit Industry'}</span>
      </nav>
      <header className="mb-6 flex items-end justify-between border-b border-divider pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white"><Building2 className="h-5 w-5" /></div>
          <div><h1 className="text-3xl font-bold text-charcoal">{mode === 'create' ? 'Create Industry' : `Edit ${item?.name || 'Industry'}`}</h1><p className="mt-1 text-sm text-muted-foreground">Manage complete industry content and metadata.</p></div>
        </div>
        <button type="button" onClick={() => navigate('/industries')} className="industry-secondary"><ArrowLeft />Back</button>
      </header>

      <form onSubmit={submit} className="space-y-5 pb-28">
        <FormSection title="Image Gallery" description="Upload, preview, reorder, and manage industry images">
          {mode === 'edit' ? (
            <div>
              <label className="industry-upload"><Upload /> Upload images<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={imageBusy} onChange={(event) => void uploadExisting(Array.from(event.target.files || []))} /></label>
              {gallery.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {gallery.map((image, index) => (
                    <div key={image.id} className="overflow-hidden rounded-xl border border-divider bg-white p-2">
                      <div className="relative h-36 overflow-hidden rounded-lg bg-surface-subtle">
                        <img src={resolveAdminAssetUrl(image.url)} alt={image.alt || image.filename} className="h-full w-full object-cover" />
                        {String(primaryImageId) === String(image.id) && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">PRIMARY</span>}
                      </div>
                      <p className="mt-2 truncate text-xs font-bold text-charcoal">{image.filename}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{image.width || 0} × {image.height || 0} · {image.format?.toUpperCase() || 'IMAGE'} · {formatBytes(image.size)}</p>
                      <label className="mt-2 block text-[10px] font-bold uppercase tracking-wider text-primary">Alt text<input defaultValue={image.alt || ''} disabled={imageBusy} maxLength={500} onBlur={(event) => void updateAlt(image.id, event.target.value)} className="industry-input mt-1 h-9 font-normal normal-case tracking-normal" /></label>
                      <div className="mt-2 grid grid-cols-4 gap-1">
                        <IconButton title="Move left" disabled={imageBusy || index === 0} onClick={() => void reorderExisting(index, -1)}><ArrowLeft /></IconButton>
                        <IconButton title="Move right" disabled={imageBusy || index === gallery.length - 1} onClick={() => void reorderExisting(index, 1)}><ArrowUp /></IconButton>
                        <IconButton title="Set primary" disabled={imageBusy} active={String(primaryImageId) === String(image.id)} onClick={() => void setExistingPrimary(image.id)}><Building2 /></IconButton>
                        <IconButton title="Delete" disabled={imageBusy} danger onClick={() => void deleteExisting(image.id)}><Trash2 /></IconButton>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <Empty label="No industry images uploaded" />}
            </div>
          ) : (
            <div>
              <label className="industry-upload"><Upload /> Add images<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => uploadPending(Array.from(event.target.files || []))} /></label>
              {pendingImages.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pendingImages.map((pending, index) => (
                    <div key={`${pending.file.name}-${index}`} className="rounded-xl border border-divider p-2">
                      <div className="relative h-36 overflow-hidden rounded-lg bg-surface-subtle">
                        <img src={URL.createObjectURL(pending.file)} alt={pending.file.name} className="h-full w-full object-cover" />
                        {pending.isPrimary && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">PRIMARY</span>}
                      </div>
                      <p className="mt-2 truncate text-xs font-bold">{pending.file.name}</p>
                      <input value={pending.alt} placeholder="Alt text" onChange={(event) => { setPendingImages((current) => current.map((image, imageIndex) => imageIndex === index ? { ...image, alt: event.target.value } : image)); markDirty(); }} className="industry-input mt-2 h-9 text-xs" />
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={() => editPendingPrimary(index)} className="industry-small">{pending.isPrimary ? 'Primary' : 'Set primary'}</button>
                        <button type="button" onClick={() => removePending(index)} className="industry-small text-red-600"><Trash2 /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <Empty label="No images selected" />}
            </div>
          )}
        </FormSection>

        <FormSection title="Industry Details" description="Core public-facing industry information">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Industry Name *" error={errors.name}><input value={values.name} onChange={(event) => update('name', event.target.value)} className="industry-input" /></Field>
            <Field label="Title"><input value={values.title} onChange={(event) => update('title', event.target.value)} className="industry-input" /></Field>
            <Field label="Slug *" error={errors.slug} help="Lowercase letters, numbers, and hyphens only"><input value={values.slug} onChange={(event) => update('slug', event.target.value.toLowerCase())} className="industry-input font-mono" /></Field>
            <Field label="Subtitle"><input value={values.subtitle} onChange={(event) => update('subtitle', event.target.value)} className="industry-input" /></Field>
            <Field label="Display Order"><input type="number" value={values.order} onChange={(event) => update('order', Number(event.target.value))} className="industry-input" /></Field>
            <Field label="Canonical Path"><input value={values.path} onChange={(event) => update('path', event.target.value)} placeholder="/industries/industry-slug" className="industry-input font-mono" /></Field>
            <Field label="Intro" wide><textarea rows={3} value={values.intro} onChange={(event) => update('intro', event.target.value)} className="industry-input resize-y py-3" /></Field>
            <Field label="Description" wide><textarea rows={5} value={values.description} onChange={(event) => update('description', event.target.value)} className="industry-input resize-y py-3" /></Field>
          </div>
        </FormSection>

        <div className="grid gap-5 lg:grid-cols-2">
          <FormSection title="Capabilities" description="Add each capability as a separate entry">
            <DynamicList
              values={values.capabilities}
              placeholder="Capability"
              onAdd={() => { setValues((current: any) => ({ ...current, capabilities: [...current.capabilities, ''] })); markDirty(); }}
              onChange={(index, value) => setValues((current: any) => ({ ...current, capabilities: current.capabilities.map((item: string, itemIndex: number) => itemIndex === index ? value : item) }))}
              onRemove={(index) => { setValues((current: any) => ({ ...current, capabilities: current.capabilities.filter((_: string, itemIndex: number) => itemIndex !== index) })); markDirty(); }}
              onMove={moveArrayItem}
              valueKey="capabilities"
              onDirty={markDirty}
            />
          </FormSection>
          <FormSection title="Industry Standards" description="Add standards individually">
            <DynamicList
              values={values.standards}
              placeholder="Standard, for example ISO 9001:2015"
              onAdd={() => { setValues((current: any) => ({ ...current, standards: [...current.standards, ''] })); markDirty(); }}
              onChange={(index, value) => setValues((current: any) => ({ ...current, standards: current.standards.map((item: string, itemIndex: number) => itemIndex === index ? value : item) }))}
              onRemove={(index) => { setValues((current: any) => ({ ...current, standards: current.standards.filter((_: string, itemIndex: number) => itemIndex !== index) })); markDirty(); }}
              onMove={moveArrayItem}
              valueKey="standards"
              onDirty={markDirty}
            />
          </FormSection>
        </div>

        <FormSection title="Associated Products" description="Preserve product names, paths, and application arrays">
          <div className="space-y-3">
            {values.details.map((detail: Detail, index: number) => (
              <div key={index} className="rounded-xl border border-divider bg-surface-subtle p-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Product Name"><input value={detail.product.name} onChange={(event) => setValues((current: any) => ({ ...current, details: current.details.map((item: Detail, itemIndex: number) => itemIndex === index ? { product: { ...item.product, name: event.target.value } } : item) }))} className="industry-input" /></Field>
                  <Field label="Product Path"><input value={detail.product.path} onChange={(event) => setValues((current: any) => ({ ...current, details: current.details.map((item: Detail, itemIndex: number) => itemIndex === index ? { product: { ...item.product, path: event.target.value } } : item) }))} placeholder="/products/product-slug" className="industry-input font-mono" /></Field>
                  <div className="md:col-span-2">
                    <div className="mb-2 flex items-center justify-between"><label className="form-label">Product Uses / Applications</label><button type="button" onClick={() => { setValues((current: any) => ({ ...current, details: current.details.map((item: Detail, itemIndex: number) => itemIndex === index ? { product: { ...item.product, use: [...item.product.use, ''] } } : item) })); markDirty(); }} className="industry-small"><Plus />Add use</button></div>
                    <div className="space-y-2">
                      {detail.product.use.map((use, useIndex) => (
                        <div key={useIndex} className="flex gap-2">
                          <input value={use} onChange={(event) => setValues((current: any) => ({ ...current, details: current.details.map((item: Detail, itemIndex: number) => itemIndex === index ? { product: { ...item.product, use: item.product.use.map((value: string, valueIndex: number) => valueIndex === useIndex ? event.target.value : value) } } : item) }))} className="industry-input h-10" />
                          <IconButton title="Remove use" danger onClick={() => setValues((current: any) => ({ ...current, details: current.details.map((item: Detail, itemIndex: number) => itemIndex === index ? { product: { ...item.product, use: item.product.use.filter((_: string, valueIndex: number) => valueIndex !== useIndex) } } : item) }))}><Trash2 /></IconButton>
                        </div>
                      ))}
                      {!detail.product.use.length && <p className="text-xs text-muted-foreground">No applications added.</p>}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex justify-end"><button type="button" onClick={() => { setValues((current: any) => ({ ...current, details: current.details.filter((_: Detail, itemIndex: number) => itemIndex !== index) })); markDirty(); }} className="industry-small text-red-600"><Trash2 />Remove product</button></div>
              </div>
            ))}
            <button type="button" onClick={() => { setValues((current: any) => ({ ...current, details: [...current.details, { product: { name: '', use: [], path: '' } }] })); markDirty(); }} className="industry-small"><Plus />Add associated product</button>
          </div>
        </FormSection>

        <FormSection title="Associated Materials" description="Add material names and public paths">
          <div className="space-y-2">
            {values.materials.map((material: Material, index: number) => (
              <div key={index} className="grid gap-2 rounded-xl border border-divider p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px]">
                <input value={material.name} placeholder="Material name" onChange={(event) => setValues((current: any) => ({ ...current, materials: current.materials.map((item: Material, itemIndex: number) => itemIndex === index ? { ...item, name: event.target.value } : item) }))} className="industry-input h-10" />
                <input value={material.path} placeholder="Material path" onChange={(event) => setValues((current: any) => ({ ...current, materials: current.materials.map((item: Material, itemIndex: number) => itemIndex === index ? { ...item, path: event.target.value } : item) }))} className="industry-input h-10 font-mono" />
                <IconButton title="Remove material" danger onClick={() => { setValues((current: any) => ({ ...current, materials: current.materials.filter((_: Material, itemIndex: number) => itemIndex !== index) })); markDirty(); }}><Trash2 /></IconButton>
              </div>
            ))}
            <button type="button" onClick={() => { setValues((current: any) => ({ ...current, materials: [...current.materials, { name: '', path: '' }] })); markDirty(); }} className="industry-small"><Plus />Add material</button>
          </div>
        </FormSection>

        <FormSection title="SEO Metadata" description="Search result title, description, canonical path, and keywords">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Meta Title"><input value={values.seo.metaTitle} onChange={(event) => update('seo.metaTitle', event.target.value)} className="industry-input" /></Field>
            <Field label="Canonical Path"><input value={values.seo.canonicalPath} onChange={(event) => update('seo.canonicalPath', event.target.value)} className="industry-input font-mono" /></Field>
            <Field label="Meta Description" wide><textarea rows={3} value={values.seo.metaDescription} onChange={(event) => update('seo.metaDescription', event.target.value)} className="industry-input resize-y py-3" /></Field>
            <div className="md:col-span-2">
              <label className="form-label">SEO Keywords</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {values.seo.keywords.map((keyword: string, index: number) => (
                  <span key={index} className="flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2 py-1">
                    <input value={keyword} onChange={(event) => update('seo.keywords', values.seo.keywords.map((item: string, itemIndex: number) => itemIndex === index ? event.target.value : item))} className="w-32 border-0 bg-transparent px-1 text-xs font-semibold outline-none" />
                    <button type="button" onClick={() => update('seo.keywords', values.seo.keywords.filter((_: string, itemIndex: number) => itemIndex !== index))} className="text-muted-foreground"><XIcon /></button>
                  </span>
                ))}
                <button type="button" onClick={() => update('seo.keywords', [...values.seo.keywords, ''])} className="industry-small"><Plus />Add keyword</button>
              </div>
            </div>
          </div>
        </FormSection>

        <div className="grid gap-5 xl:grid-cols-2">
          <SocialForm
            title="Open Graph Metadata"
            fields={[
              { key: 'ogTitle', label: 'OG Title' },
              { key: 'ogDescription', label: 'OG Description', textarea: true },
              { key: 'ogType', label: 'OG Type' },
              { key: 'ogImage', label: 'OG Image' },
            ]}
            values={values.seo}
            gallery={gallery}
            onUpdate={(key, value) => update(`seo.${key}`, value)}
          />
          <SocialForm
            title="Twitter Card Metadata"
            fields={[
              { key: 'twitterCard', label: 'Twitter Card Type' },
              { key: 'twitterTitle', label: 'Twitter Title' },
              { key: 'twitterDescription', label: 'Twitter Description', textarea: true },
              { key: 'twitterImage', label: 'Twitter Image' },
            ]}
            values={values.seo}
            gallery={gallery}
            onUpdate={(key, value) => update(`seo.${key}`, value)}
          />
        </div>

        {errors.submit && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{errors.submit}</div>}
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-divider bg-white/95 px-4 py-3 backdrop-blur sm:left-[var(--sidebar-width,0px)]">
          <div className="mx-auto flex max-w-[1500px] justify-end gap-3">
            <button type="button" disabled={saving} onClick={() => navigate('/industries')} className="industry-secondary h-11">Cancel</button>
            <button type="submit" disabled={saving} className="industry-primary h-11"><Save />{saving ? 'Saving...' : 'Save Industry'}</button>
          </div>
        </div>
      </form>
      <IndustryFormStyles />
    </div>
  );
}

function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5"><div className="mb-4"><h2 className="text-xl font-bold text-charcoal">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>{children}</section>;
}

function Field({ label, help, error, wide, children }: { label: string; help?: string; error?: string; wide?: boolean; children: React.ReactNode }) {
  return <div className={wide ? 'md:col-span-2' : ''}><label className="form-label">{label}</label><div className="mt-1">{children}</div>{help && <p className="mt-1 text-xs text-muted-foreground">{help}</p>} {error && <p className="mt-1 text-xs font-bold text-red-600">{error}</p>}</div>;
}

function DynamicList({ values, placeholder, onAdd, onChange, onRemove, onMove, valueKey, onDirty }: {
  values: string[]; placeholder: string; onAdd: () => void; onChange: (index: number, value: string) => void; onRemove: (index: number) => void;
  onMove: (key: 'capabilities' | 'standards', index: number, direction: -1 | 1) => void;
  valueKey: 'capabilities' | 'standards'; onDirty: () => void;
}) {
  return <div className="space-y-2">{values.map((value, index) => (
    <div key={index} className="grid grid-cols-[36px_minmax(0,1fr)_36px_36px] gap-2">
      <IconButton title="Move up" disabled={index === 0} onClick={() => onMove(valueKey, index, -1)}><ArrowUp /></IconButton>
      <input value={value} placeholder={placeholder} onChange={(event) => { onChange(index, event.target.value); onDirty(); }} className="industry-input h-10" />
      <IconButton title="Move down" disabled={index === values.length - 1} onClick={() => onMove(valueKey, index, 1)}><ArrowDown /></IconButton>
      <IconButton title="Remove" danger onClick={() => onRemove(index)}><Trash2 /></IconButton>
    </div>
  ))}<button type="button" onClick={onAdd} className="industry-small"><Plus />Add</button></div>;
}

function IconButton({ title, disabled, active, danger, onClick, children }: { title: string; disabled?: boolean; active?: boolean; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" title={title} aria-label={title} disabled={disabled} onClick={onClick} className={`flex h-9 items-center justify-center rounded-lg border text-muted-foreground [&>svg]:h-3.5 [&>svg]:w-3.5 ${danger ? 'border-red-200 text-red-600' : active ? 'border-primary bg-primary/10 text-primary' : 'border-divider'}`}>{children}</button>;
}

function SocialForm({ title, fields, values, gallery, onUpdate }: { title: string; fields: Array<{ key: string; label: string; textarea?: boolean }>; values: any; gallery: EntityImage[]; onUpdate: (key: string, value: string) => void }) {
  const imageKey = fields.find((field) => field.key.endsWith('Image'))?.key;
  const imageValue = imageKey ? values[imageKey] : '';
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [imageValue]);
  return (
    <FormSection title={title} description="Social preview and sharing metadata">
      <div className="mb-4 h-44 overflow-hidden rounded-xl border border-divider bg-surface-subtle">
        {imageValue && !failed ? <img src={resolveAdminAssetUrl(imageValue)} alt={title} className="h-full w-full object-cover" onError={() => setFailed(true)} /> : <div className="flex h-full flex-col items-center justify-center text-muted-foreground"><Upload className="h-8 w-8" /><span className="mt-2 text-xs font-bold">No social image preview</span></div>}
      </div>
      <div className="space-y-3">
        {fields.map((field) => (
          <Field key={field.key} label={field.label}>
            {field.textarea ? <textarea rows={3} value={values[field.key] || ''} onChange={(event) => onUpdate(field.key, event.target.value)} className="industry-input resize-y py-3" /> : (
              <input value={values[field.key] || ''} onChange={(event) => onUpdate(field.key, event.target.value)} className="industry-input" />
            )}
          </Field>
        ))}
        {gallery.length > 0 && imageKey && (
          <label className="block"><span className="form-label">Use uploaded gallery image</span><select value="" onChange={(event) => event.target.value && onUpdate(imageKey, event.target.value)} className="industry-input mt-1 h-10"><option value="">Choose an image</option>{gallery.map((image) => <option key={image.id} value={image.url}>{image.filename || image.url}</option>)}</select></label>
        )}
      </div>
    </FormSection>
  );
}

function Empty({ label }: { label: string }) { return <div className="mt-4 rounded-xl border border-dashed border-divider px-4 py-8 text-center text-sm text-muted-foreground">{label}</div>; }
function FormState({ title, detail }: { title: string; detail: string }) { return <div className="px-6 py-24 text-center"><h1 className="text-2xl font-bold text-charcoal">{title}</h1><p className="mt-2 text-sm text-muted-foreground">{detail}</p></div>; }
function XIcon() { return <span aria-hidden="true" className="px-1 text-sm">×</span>; }
function formatBytes(value?: number) { if (!value) return '0 KB'; if (value < 1048576) return `${(value / 1024).toFixed(1)} KB`; return `${(value / 1048576).toFixed(1)} MB`; }

function IndustryFormStyles() {
  return <style>{`
    .form-label{display:block;font-size:.75rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:hsl(var(--primary))}
    .industry-input{display:block;width:100%;height:44px;border:1px solid hsl(var(--divider));border-radius:.75rem;background:white;padding:.5rem .75rem;font-size:.875rem;color:hsl(var(--charcoal));outline:none}
    .industry-input:focus{border-color:hsl(var(--primary));box-shadow:0 0 0 3px hsl(var(--primary)/.1)}
    .industry-primary,.industry-secondary,.industry-small,.industry-upload{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border-radius:.75rem;font-size:.875rem;font-weight:700}
    .industry-primary{background:hsl(var(--primary));color:white;padding:0 1rem}
    .industry-primary svg,.industry-secondary svg,.industry-small svg,.industry-upload svg{width:1rem;height:1rem}
    .industry-primary:disabled,.industry-secondary:disabled{opacity:.5}
    .industry-secondary{height:44px;border:1px solid hsl(var(--divider));background:white;padding:0 1rem;color:hsl(var(--charcoal))}
    .industry-small{height:36px;border:1px solid hsl(var(--divider));background:white;padding:0 .75rem;color:hsl(var(--charcoal))}
    .industry-upload{position:relative;height:44px;border:1px solid hsl(var(--primary)/.25);background:hsl(var(--primary)/.06);padding:0 1rem;color:hsl(var(--primary))}
    .industry-upload input{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}
  `}</style>;
}
