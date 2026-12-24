import React from 'react';
import { ArrowLeft, ImagePlus, Save, Trash2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { uploadService } from '../services/uploadService';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { EntityImage } from '../types/admin';

type SubcategoryValues = {
  name: string;
  slug: string;
  category: string;
  experience: 'semi_finished' | 'machine_components';
  order: number;
  description: string[];
  heroTitle: string;
  heroSubtitle: string;
  materials: string[];
  applications: string[];
  downloads: Array<{ label: string; url: string }>;
  technicalCharacteristics: string[];
  specifications: Record<string, unknown>;
  seo: { metaTitle: string; metaDescription: string; keywords: string[] };
};

const emptyValues: SubcategoryValues = {
  name: '',
  slug: '',
  category: '',
  experience: 'semi_finished',
  order: 99,
  description: [],
  heroTitle: '',
  heroSubtitle: '',
  materials: [],
  applications: [],
  downloads: [],
  technicalCharacteristics: [],
  specifications: {},
  seo: { metaTitle: '', metaDescription: '', keywords: [] },
};

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function setByKey(current: SubcategoryValues, key: string, value: unknown): SubcategoryValues {
  if (key === 'seo.metaTitle') return { ...current, seo: { ...current.seo, metaTitle: String(value ?? '') } };
  if (key === 'seo.metaDescription') return { ...current, seo: { ...current.seo, metaDescription: String(value ?? '') } };
  return { ...current, [key]: value } as SubcategoryValues;
}

export default function SubcategoryFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const repository = useRepository();
  const { item, loading, error, save } = useResourceItem('subcategories', mode === 'edit' ? id : undefined);
  const [values, setValues] = React.useState<SubcategoryValues>(emptyValues);
  const [initialValues, setInitialValues] = React.useState('');
  const [categories, setCategories] = React.useState<any[]>([]);
  const [materials, setMaterials] = React.useState<any[]>([]);
  const [categorySearch, setCategorySearch] = React.useState('');
  const [materialSearch, setMaterialSearch] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [slugEdited, setSlugEdited] = React.useState(mode === 'edit');
  const [gallery, setGallery] = React.useState<EntityImage[]>([]);
  const [primaryImageId, setPrimaryImageId] = React.useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = React.useState<Array<{ file: File; alt: string }>>([]);
  const [pendingPrimaryIndex, setPendingPrimaryIndex] = React.useState<number>(0);
  const [imageBusy, setImageBusy] = React.useState(false);
  const [imageError, setImageError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      repository.list('categories', { pageSize: 200 }),
      repository.list('materials', { pageSize: 200 }),
    ]).then(([categoryResult, materialResult]) => {
      if (!active) return;
      setCategories(categoryResult.rows);
      setMaterials(materialResult.rows);
    }).catch(() => {
      if (active) { setCategories([]); setMaterials([]); }
    });
    return () => { active = false; };
  }, [repository]);

  React.useEffect(() => {
    if (mode !== 'edit' || !item) return;
    const raw = item as any;
    const categoryValue = raw.categoryId
      || (typeof raw.category === 'object' ? String(raw.category.id || raw.category._id || '') : String(raw.category || ''));
    const next: SubcategoryValues = {
      name: raw.name || '',
      slug: raw.slug || '',
      category: categoryValue,
      experience: raw.experience === 'machine_components' ? 'machine_components' : 'semi_finished',
      order: Number(raw.order ?? 99),
      description: Array.isArray(raw.descriptionArray) ? [...raw.descriptionArray] : Array.isArray(raw.description) ? [...raw.description] : [],
      heroTitle: raw.heroTitle || '',
      heroSubtitle: raw.heroSubtitle || '',
      materials: Array.isArray(raw.materials) ? raw.materials.map((entry: any) => typeof entry === 'object' ? String(entry.id || entry._id || '') : String(entry)).filter(Boolean) : [],
      applications: Array.isArray(raw.applications) ? [...raw.applications] : [],
      downloads: Array.isArray(raw.downloadRecords) ? raw.downloadRecords.map((entry: any) => ({ label: entry.label || '', url: entry.url || '' })) : Array.isArray(raw.downloads) ? raw.downloads.map((entry: any) => typeof entry === 'object' ? ({ label: entry.label || '', url: entry.url || '' }) : { label: '', url: String(entry) }) : [],
      technicalCharacteristics: Array.isArray(raw.technicalCharacteristics) ? [...raw.technicalCharacteristics] : [],
      specifications: raw.specifications && typeof raw.specifications === 'object' ? { ...raw.specifications } : {},
      seo: {
        metaTitle: raw.seo?.metaTitle || '',
        metaDescription: raw.seo?.metaDescription || '',
        keywords: Array.isArray(raw.seo?.keywords) ? [...raw.seo.keywords] : [],
      },
    };
    setValues(next);
    setInitialValues(JSON.stringify(next));
    setGallery(Array.isArray(raw.images) ? [...raw.images].sort((a: any, b: any) => Number(a.order ?? 0) - Number(b.order ?? 0)) : []);
    setPrimaryImageId(raw.primaryImageId || null);
  }, [item, mode]);

  React.useEffect(() => {
    if (mode !== 'create') return;
    setInitialValues(JSON.stringify(emptyValues));
  }, [mode]);

  const dirty = JSON.stringify(values) !== initialValues || pendingFiles.length > 0;
  React.useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const update = (key: string, value: unknown) => setValues((current) => setByKey(current, key, value));

  const updateName = (name: string) => {
    setValues((current) => ({
      ...current,
      name,
      slug: slugEdited ? current.slug : slugify(name),
    }));
  };

  const uploadEditImages = async (files: File[]) => {
    if (!files.length || !item?.id) return;
    setImageBusy(true);
    setImageError('');
    try {
      const result = await uploadService.uploadEntityImages('subcategories', String(item.id), files);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      toast.push(`${files.length} image${files.length === 1 ? '' : 's'} uploaded.`, 'success');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to upload images.');
    } finally {
      setImageBusy(false);
    }
  };

  const removeExistingImage = async (imageId: string) => {
    if (!item?.id || !window.confirm('Delete this image?')) return;
    setImageBusy(true);
    try {
      const result = await uploadService.deleteEntityImage('subcategories', String(item.id), imageId);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to delete image.');
    } finally {
      setImageBusy(false);
    }
  };

  const setExistingPrimary = async (imageId: string) => {
    if (!item?.id) return;
    setImageBusy(true);
    try {
      const result = await uploadService.setEntityPrimaryImage('subcategories', String(item.id), imageId);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to set the primary image.');
    } finally {
      setImageBusy(false);
    }
  };

  const reorderExisting = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (!item?.id || target < 0 || target >= gallery.length) return;
    const reordered = [...gallery];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setImageBusy(true);
    try {
      const result = await uploadService.reorderEntityImages('subcategories', String(item.id), reordered.map((image) => image.id));
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to reorder images.');
    } finally {
      setImageBusy(false);
    }
  };

  const updateAlt = async (imageId: string, alt: string) => {
    if (!item?.id) return;
    setImageBusy(true);
    try {
      const result = await uploadService.updateEntityImageAlt('subcategories', String(item.id), imageId, alt);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to update alt text.');
    } finally {
      setImageBusy(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!values.name.trim()) nextErrors.name = 'Name is required.';
    if (!values.slug.trim()) nextErrors.slug = 'Slug is required.';
    if (!values.category) nextErrors.category = 'Parent category is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const payload: any = {
        id: mode === 'edit' ? item?.id : undefined,
        name: values.name.trim(),
        slug: values.slug.trim().toLowerCase(),
        category: values.category,
        experience: values.experience,
        order: Number(values.order ?? 99),
        description: values.description.filter((entry) => entry.trim()),
        heroTitle: values.heroTitle,
        heroSubtitle: values.heroSubtitle,
        materials: values.materials,
        applications: values.applications.filter((entry) => entry.trim()),
        downloads: values.downloads.filter((entry) => entry.label.trim() || entry.url.trim()).map((entry) => ({ label: entry.label.trim(), url: entry.url.trim() })),
        technicalCharacteristics: values.technicalCharacteristics.filter((entry) => entry.trim()),
        specifications: values.specifications,
        seo: {
          metaTitle: values.seo.metaTitle,
          metaDescription: values.seo.metaDescription,
          keywords: values.seo.keywords.filter((entry) => entry.trim()),
        },
      };
      const saved = await save(payload);
      if (mode === 'create' && pendingFiles.length && saved?.id) {
        const result = await uploadService.uploadEntityImages('subcategories', String(saved.id), pendingFiles.map((entry) => entry.file));
        if (result.images.length) {
          const primary = result.images[pendingPrimaryIndex] || result.images[0];
          await uploadService.setEntityPrimaryImage('subcategories', String(saved.id), primary.id);
          await Promise.all(pendingFiles.map((entry, index) =>
            entry.alt.trim() ? uploadService.updateEntityImageAlt('subcategories', String(saved.id), result.images[index].id, entry.alt.trim()) : Promise.resolve(result)
          ));
        }
      }
      toast.push(mode === 'create' ? 'Subcategory created successfully.' : 'Subcategory updated successfully.', 'success');
      navigate('/subcategories');
    } catch (err: any) {
      toast.push(err?.message || 'Unable to save subcategory.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6"><div className="h-64 animate-pulse rounded-[28px] border border-divider bg-white" /></div>;
  if (mode === 'edit' && (error || !item)) return <div className="m-6 rounded-[28px] border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error || 'Subcategory unavailable.'}</div>;

  const filteredCategories = categories.filter((category) => {
    const label = String(category.name || category.slug || '').toLowerCase();
    return label.includes(categorySearch.toLowerCase());
  });
  const filteredMaterials = materials.filter((material) => String(material.name || material.slug || '').toLowerCase().includes(materialSearch.toLowerCase()));

  const StringArrayEditor = ({ label, field, addLabel }: { label: string; field: 'description' | 'applications' | 'technicalCharacteristics'; addLabel: string }) => (
    <section className="rounded-[28px] border border-divider bg-white p-5">
      <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">{label}</h2>
      <div className="space-y-2">
        {(values[field] as string[]).map((entry, index) => (
          <div key={index} className="flex gap-2">
            {field === 'description' ? <textarea value={entry} onChange={(event) => update(field, (values[field] as string[]).map((item, itemIndex) => itemIndex === index ? event.target.value : item))} className="min-h-20 flex-1 rounded-2xl border border-divider px-3 py-2 text-sm" /> : <input value={entry} onChange={(event) => update(field, (values[field] as string[]).map((item, itemIndex) => itemIndex === index ? event.target.value : item))} className="h-11 flex-1 rounded-2xl border border-divider px-3 text-sm" />}
            <button type="button" onClick={() => update(field, (values[field] as string[]).filter((_, itemIndex) => itemIndex !== index))} className="h-11 rounded-2xl border border-divider px-3 text-red-600"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => update(field, [...(values[field] as string[]), ''])} className="h-10 rounded-2xl border border-primary/30 bg-primary/5 px-4 text-sm font-bold text-primary">{addLabel}</button>
      </div>
    </section>
  );

  return (
    <div className="min-w-0 space-y-5 p-4 pb-28 md:p-6 md:pb-28">
      <nav className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><button type="button" onClick={() => navigate('/subcategories')} className="hover:text-primary">Subcategories</button><span>/</span><span className="text-charcoal">{mode === 'create' ? 'Create' : 'Edit'}</span></nav>
      <header className="flex items-center justify-between rounded-[28px] border border-divider bg-white p-5">
        <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Subcategory Management</p><h1 className="mt-1 text-3xl font-bold text-charcoal">{mode === 'create' ? 'Create Subcategory' : `Edit ${values.name || 'Subcategory'}`}</h1></div>
        <button type="button" onClick={() => { if (!dirty || window.confirm('Discard unsaved changes?')) navigate('/subcategories'); }} className="inline-flex h-10 items-center gap-2 rounded-2xl border border-divider px-3 text-sm font-semibold"><ArrowLeft className="h-4 w-4" /> Back</button>
      </header>

      <form onSubmit={submit} className="space-y-5">
        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">1. Basic Information</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" error={errors.name}><input value={values.name} onChange={(event) => updateName(event.target.value)} className="h-11 w-full rounded-2xl border border-divider px-3 text-sm" /></Field>
            <Field label="Slug" error={errors.slug}><input value={values.slug} onChange={(event) => { setSlugEdited(true); update('slug', event.target.value); }} className="h-11 w-full rounded-2xl border border-divider px-3 text-sm" /></Field>
            <Field label="Parent Category" error={errors.category}>
              <input value={categorySearch} onChange={(event) => setCategorySearch(event.target.value)} placeholder="Search categories..." className="mb-2 h-10 w-full rounded-2xl border border-divider px-3 text-sm" />
              <select value={values.category} onChange={(event) => update('category', event.target.value)} className="h-11 w-full rounded-2xl border border-divider bg-white px-3 text-sm"><option value="">Select category</option>{filteredCategories.map((category) => <option key={category.id} value={category.id}>{category.name || category.slug}</option>)}</select>
            </Field>
            <Field label="Experience"><select value={values.experience} onChange={(event) => update('experience', event.target.value)} className="h-11 w-full rounded-2xl border border-divider bg-white px-3 text-sm"><option value="semi_finished">Semi Finished</option><option value="machine_components">Machine Components</option></select></Field>
            <Field label="Display Order"><input type="number" min="0" value={values.order} onChange={(event) => update('order', Number(event.target.value))} className="h-11 w-full rounded-2xl border border-divider px-3 text-sm" /></Field>
          </div>
        </section>

        <StringArrayEditor label="2. Description" field="description" addLabel="Add description line" />

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">3. Hero Content</h2>
          <div className="grid gap-4 md:grid-cols-2"><Field label="Hero Title"><input value={values.heroTitle} onChange={(event) => update('heroTitle', event.target.value)} className="h-11 w-full rounded-2xl border border-divider px-3 text-sm" /></Field><Field label="Hero Subtitle"><input value={values.heroSubtitle} onChange={(event) => update('heroSubtitle', event.target.value)} className="h-11 w-full rounded-2xl border border-divider px-3 text-sm" /></Field></div>
        </section>

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">4. Image Management</h2>
          {imageError && <p className="mb-3 rounded-2xl bg-red-50 p-3 text-sm text-red-700">{imageError}</p>}
          {mode === 'create' ? (
            <div className="space-y-4">
              <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 text-sm font-bold text-primary"><ImagePlus className="h-4 w-4" /> Upload multiple images<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const files = Array.from(event.target.files || []); setPendingFiles((current) => [...current, ...files.map((file) => ({ file, alt: '' }))]); }} /></label>
              {pendingFiles.length > 0 ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{pendingFiles.map((entry, index) => <article key={`${entry.file.name}-${index}`} className={`rounded-[24px] border p-2 ${pendingPrimaryIndex === index ? 'border-primary ring-2 ring-primary/10' : 'border-divider'}`}><img src={URL.createObjectURL(entry.file)} alt={entry.alt || entry.file.name} className="h-40 w-full rounded-2xl bg-surface-subtle object-contain" /><div className="mt-2 space-y-2"><input value={entry.alt} onChange={(event) => setPendingFiles((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, alt: event.target.value } : item))} placeholder="Alt text" className="h-9 w-full rounded-xl border border-divider px-2 text-xs" /><div className="flex gap-2"><button type="button" onClick={() => setPendingPrimaryIndex(index)} className="rounded-xl bg-surface-subtle px-2 py-1.5 text-xs font-bold">{pendingPrimaryIndex === index ? 'Primary' : 'Set primary'}</button><button type="button" onClick={() => setPendingFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="ml-auto rounded-xl px-2 py-1.5 text-xs font-bold text-red-600">Remove</button></div></div></article>)}</div> : <p className="text-sm text-muted-foreground">No images selected.</p>}
            </div>
          ) : (
            <div className="space-y-4">
              <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 text-sm font-bold text-primary"><ImagePlus className="h-4 w-4" /> Upload images<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={imageBusy} className="hidden" onChange={(event) => void uploadEditImages(Array.from(event.target.files || []))} /></label>
              {gallery.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{gallery.map((image, index) => <article key={image.id} className={`rounded-[24px] border p-2 ${primaryImageId === image.id ? 'border-primary ring-2 ring-primary/10' : 'border-divider'}`}><img src={resolveAdminAssetUrl(image.url)} alt={image.alt || image.filename} className="h-40 w-full rounded-2xl bg-surface-subtle object-contain" /><p className="mt-2 truncate px-1 text-xs font-bold">{image.filename}</p><p className="px-1 text-[11px] text-muted-foreground">{image.format?.toUpperCase?.() || image.format} · {image.width || '-'}x{image.height || '-'}</p><input defaultValue={image.alt || ''} onBlur={(event) => void updateAlt(image.id, event.target.value)} placeholder="Alt text" className="mt-2 h-9 w-full rounded-xl border border-divider px-2 text-xs" /><div className="mt-2 flex flex-wrap gap-1"><button type="button" disabled={imageBusy} onClick={() => void setExistingPrimary(image.id)} className="rounded-xl bg-surface-subtle px-2 py-1.5 text-xs font-bold">{primaryImageId === image.id ? 'Primary' : 'Set primary'}</button><button type="button" disabled={imageBusy || index === 0} onClick={() => void reorderExisting(index, -1)} className="rounded-xl border border-divider px-2 py-1.5 text-xs">Up</button><button type="button" disabled={imageBusy || index === gallery.length - 1} onClick={() => void reorderExisting(index, 1)} className="rounded-xl border border-divider px-2 py-1.5 text-xs">Down</button><button type="button" disabled={imageBusy} onClick={() => void removeExistingImage(image.id)} className="ml-auto rounded-xl px-2 py-1.5 text-xs font-bold text-red-600">Delete</button></div></article>)}</div> : <p className="text-sm text-muted-foreground">No images uploaded.</p>}
            </div>
          )}
        </section>

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">5. Materials</h2>
          <input value={materialSearch} onChange={(event) => setMaterialSearch(event.target.value)} placeholder="Search materials..." className="h-10 w-full rounded-2xl border border-divider px-3 text-sm" />
          <select value="" onChange={(event) => { const materialId = event.target.value; if (materialId && !values.materials.includes(materialId)) update('materials', [...values.materials, materialId]); }} className="mt-2 h-11 w-full rounded-2xl border border-divider bg-white px-3 text-sm"><option value="">Add material</option>{filteredMaterials.map((material) => <option key={material.id} value={material.id}>{material.name || material.slug}</option>)}</select>
          <div className="mt-3 flex flex-wrap gap-2">{values.materials.length ? values.materials.map((materialId) => { const material = materials.find((entry) => entry.id === materialId); return <span key={materialId} className="inline-flex items-center gap-2 rounded-full border border-divider px-3 py-1.5 text-xs font-semibold">{material?.name || material?.slug || materialId}<button type="button" onClick={() => update('materials', values.materials.filter((entry) => entry !== materialId))} className="text-red-600"><X className="h-3.5 w-3.5" /></button></span>; }) : <p className="text-sm text-muted-foreground">No materials selected.</p>}</div>
        </section>

        <StringArrayEditor label="6. Applications" field="applications" addLabel="Add application" />
        <StringArrayEditor label="7. Technical Characteristics" field="technicalCharacteristics" addLabel="Add characteristic" />

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">8. Downloads</h2>
          <div className="space-y-3">{values.downloads.map((download, index) => <div key={index} className="grid gap-2 rounded-2xl border border-divider p-3 md:grid-cols-[1fr_1fr_auto]"><input value={download.label} onChange={(event) => update('downloads', values.downloads.map((entry, entryIndex) => entryIndex === index ? { ...entry, label: event.target.value } : entry))} placeholder="Download title/name" className="h-10 rounded-xl border border-divider px-3 text-sm" /><input value={download.url} onChange={(event) => update('downloads', values.downloads.map((entry, entryIndex) => entryIndex === index ? { ...entry, url: event.target.value } : entry))} placeholder="File URL" className="h-10 rounded-xl border border-divider px-3 text-sm" /><button type="button" onClick={() => update('downloads', values.downloads.filter((_, entryIndex) => entryIndex !== index))} className="h-10 rounded-xl border border-divider px-3 text-red-600"><Trash2 className="h-4 w-4" /></button></div>)}<button type="button" onClick={() => update('downloads', [...values.downloads, { label: '', url: '' }])} className="h-10 rounded-2xl border border-primary/30 bg-primary/5 px-4 text-sm font-bold text-primary">Add download</button></div>
        </section>

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">9. Specifications</h2>
          <p className="mb-3 text-xs text-muted-foreground">Values may be text, numbers, arrays, or nested objects. Enter JSON for structured values.</p>
          <div className="space-y-3">{Object.entries(values.specifications).map(([key, value], index) => <div key={`${key}-${index}`} className="grid gap-2 rounded-2xl border border-divider p-3 md:grid-cols-[0.7fr_1fr_auto]"><input value={key} onChange={(event) => { const nextKey = event.target.value; const next = { ...values.specifications }; delete next[key]; if (nextKey) next[nextKey] = value; update('specifications', next); }} placeholder="Specification name" className="h-10 rounded-xl border border-divider px-3 text-sm" /><textarea defaultValue={typeof value === 'string' ? value : JSON.stringify(value, null, 2)} onBlur={(event) => { let parsed: unknown = event.target.value; try { parsed = JSON.parse(event.target.value); } catch { /* Keep as text */ } update('specifications', { ...values.specifications, [key]: parsed }); }} placeholder="Value" className="min-h-20 rounded-xl border border-divider px-3 py-2 text-sm" /><button type="button" onClick={() => { const next = { ...values.specifications }; delete next[key]; update('specifications', next); }} className="h-10 rounded-xl border border-divider px-3 text-red-600"><Trash2 className="h-4 w-4" /></button></div>)}<button type="button" onClick={() => update('specifications', { ...values.specifications, '': '' })} className="h-10 rounded-2xl border border-primary/30 bg-primary/5 px-4 text-sm font-bold text-primary">Add specification</button></div>
        </section>

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">10. SEO Information</h2>
          <div className="grid gap-4 md:grid-cols-2"><Field label="Meta Title"><input value={values.seo.metaTitle} onChange={(event) => update('seo.metaTitle', event.target.value)} className="h-11 w-full rounded-2xl border border-divider px-3 text-sm" /></Field><Field label="Meta Description"><textarea value={values.seo.metaDescription} onChange={(event) => update('seo.metaDescription', event.target.value)} className="min-h-24 w-full rounded-2xl border border-divider px-3 py-2 text-sm" /></Field></div>
          <div className="mt-4"><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Keywords</p><div className="mt-2 flex flex-wrap gap-2">{values.seo.keywords.map((keyword, index) => <span key={index} className="inline-flex items-center rounded-full border border-divider bg-surface-subtle px-2"><input value={keyword} onChange={(event) => update('seo', { ...values.seo, keywords: values.seo.keywords.map((entry, entryIndex) => entryIndex === index ? event.target.value : entry) })} className="h-8 w-36 bg-transparent px-1 text-xs outline-none" /><button type="button" onClick={() => update('seo', { ...values.seo, keywords: values.seo.keywords.filter((_, entryIndex) => entryIndex !== index) })}><X className="h-3.5 w-3.5" /></button></span>)}<button type="button" onClick={() => update('seo', { ...values.seo, keywords: [...values.seo.keywords, ''] })} className="h-8 rounded-full border border-primary/30 bg-primary/5 px-3 text-xs font-bold text-primary">Add keyword</button></div></div>
        </section>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-divider bg-white/95 px-4 py-3 backdrop-blur md:left-auto md:w-[calc(100%-0px)]">
          <div className="mx-auto flex max-w-[1600px] justify-end gap-3"><button type="button" onClick={() => { if (!dirty || window.confirm('Discard unsaved changes?')) navigate('/subcategories'); }} className="h-11 rounded-2xl border border-divider px-5 text-sm font-bold">Cancel</button><button type="submit" disabled={saving || imageBusy} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving...' : mode === 'create' ? 'Create Subcategory' : 'Save Changes'}</button></div>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-xs font-bold uppercase tracking-widest text-muted-foreground"><span>{label}</span><div className="mt-1">{children}</div>{error && <p className="mt-1 text-xs normal-case tracking-normal text-red-600">{error}</p>}</label>;
}
