import React from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Check, Image as ImageIcon, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { uploadService } from '../services/uploadService';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { EntityImage } from '../types/admin';

type PendingImage = { file: File; preview: string; alt: string; isPrimary: boolean };

export default function BrandFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error, save } = useResourceItem('brands', mode === 'edit' ? id : undefined);
  const [name, setName] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = React.useState(false);
  const [order, setOrder] = React.useState(99);
  const [experience, setExperience] = React.useState('semi_finished');
  const [descriptions, setDescriptions] = React.useState<string[]>(['']);
  const [subcategories, setSubcategories] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [materials, setMaterials] = React.useState<any[]>([]);
  const [subCategoryId, setSubCategoryId] = React.useState('');
  const [materialIds, setMaterialIds] = React.useState<string[]>([]);
  const [subSearch, setSubSearch] = React.useState('');
  const [materialSearch, setMaterialSearch] = React.useState('');
  const [gallery, setGallery] = React.useState<EntityImage[]>([]);
  const [primaryImageId, setPrimaryImageId] = React.useState<string | null>(null);
  const [pendingImages, setPendingImages] = React.useState<PendingImage[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [imageBusy, setImageBusy] = React.useState(false);
  const [preview, setPreview] = React.useState<EntityImage | PendingImage | null>(null);

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      repository.list('subcategories', { pageSize: 200 }),
      repository.list('materials', { pageSize: 200 }),
      repository.list('categories', { pageSize: 200 }),
    ]).then(([subcategoryResult, materialResult, categoryResult]) => {
      if (!active) return;
      setSubcategories(subcategoryResult.rows ?? []);
      setMaterials(materialResult.rows ?? []);
      setCategories(categoryResult.rows ?? []);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [repository]);

  React.useEffect(() => {
    if (!item) return;
    const brand = item as any;
    setName(brand.name ?? '');
    setSlug(brand.slug ?? '');
    setSlugManuallyEdited(true);
    setOrder(Number.isFinite(Number(brand.order)) ? Number(brand.order) : 99);
    setExperience(brand.experience ?? 'semi_finished');
    const entries = Array.isArray(brand.descriptionArray)
      ? brand.descriptionArray
      : Array.isArray(brand.description)
        ? brand.description
        : brand.description
          ? [String(brand.description)]
          : [''];
    setDescriptions(entries.length ? entries : ['']);
    setSubCategoryId(
      typeof brand.subCategory === 'object'
        ? String(brand.subCategory.id ?? brand.subCategory._id ?? '')
        : String(brand.subCategory ?? brand.subCategoryId ?? '')
    );
    setMaterialIds(Array.isArray(brand.materials)
      ? brand.materials.map((material: any) => typeof material === 'object' ? String(material.id ?? material._id ?? '') : String(material)).filter(Boolean)
      : []);
    setGallery(Array.isArray(brand.images) ? [...brand.images] : []);
    setPrimaryImageId(brand.primaryImageId ?? null);
  }, [item]);

  const updateName = (value: string) => {
    setName(value);
    if (!slugManuallyEdited) setSlug(value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
  };

  const addDescription = () => setDescriptions((current) => [...current, '']);
  const removeDescription = (index: number) => setDescriptions((current) => current.length === 1 ? [''] : current.filter((_, entryIndex) => entryIndex !== index));

  const uploadPending = (files: File[]) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    const valid = files.filter((file) => allowed.includes(file.type));
    if (valid.length !== files.length) toast.push('Only JPG, PNG, and WebP images are supported.', 'error');
    setPendingImages((current) => [
      ...current,
      ...valid.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        alt: '',
        isPrimary: current.length === 0,
      })),
    ]);
  };

  const setPendingPrimary = (index: number) => {
    setPendingImages((current) => current.map((image, imageIndex) => ({ ...image, isPrimary: imageIndex === index })));
  };
  const removePending = (index: number) => {
    setPendingImages((current) => {
      const removed = current[index];
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      const next = current.filter((_, imageIndex) => imageIndex !== index);
      if (removed?.isPrimary && next.length) next[0].isPrimary = true;
      return next;
    });
  };

  const uploadExisting = async (files: File[]) => {
    if (!id) return;
    setImageBusy(true);
    try {
      const result = await uploadService.uploadEntityImages('brands', id, files);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      toast.push('Images uploaded.', 'success');
    } catch (err: any) {
      toast.push(err?.message || 'Unable to upload images.', 'error');
    } finally {
      setImageBusy(false);
    }
  };
  const deleteExisting = async (imageId: string) => {
    if (!id || !window.confirm('Delete this brand image?')) return;
    setImageBusy(true);
    try {
      const result = await uploadService.deleteEntityImage('brands', id, imageId);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      toast.push('Image deleted.', 'success');
    } catch (err: any) {
      toast.push(err?.message || 'Unable to delete image.', 'error');
    } finally {
      setImageBusy(false);
    }
  };
  const setExistingPrimary = async (imageId: string) => {
    if (!id) return;
    setImageBusy(true);
    try {
      const result = await uploadService.setEntityPrimaryImage('brands', id, imageId);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
      toast.push('Primary image updated.', 'success');
    } catch (err: any) {
      toast.push(err?.message || 'Unable to set primary image.', 'error');
    } finally {
      setImageBusy(false);
    }
  };
  const reorderExisting = async (index: number, direction: -1 | 1) => {
    if (!id) return;
    const target = index + direction;
    if (target < 0 || target >= gallery.length) return;
    const reordered = [...gallery];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setImageBusy(true);
    try {
      const result = await uploadService.reorderEntityImages('brands', id, reordered.map((image) => image.id));
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (err: any) {
      toast.push(err?.message || 'Unable to reorder images.', 'error');
    } finally {
      setImageBusy(false);
    }
  };
  const updateAlt = async (imageId: string, alt: string) => {
    if (!id) return;
    try {
      const result = await uploadService.updateEntityImageAlt('brands', id, imageId, alt);
      setGallery(result.images);
      setPrimaryImageId(result.primaryImageId);
    } catch (err: any) {
      toast.push(err?.message || 'Unable to update alt text.', 'error');
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    const nextErrors: Record<string, string> = {};
    if (!cleanName) nextErrors.name = 'Brand name is required.';
    if (!cleanSlug) nextErrors.slug = 'Slug is required.';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) nextErrors.slug = 'Use lowercase letters, numbers, and hyphens.';
    if (!subCategoryId) nextErrors.subCategory = 'A subcategory is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const payload = {
        id: item?.id,
        name: cleanName,
        slug: cleanSlug,
        subCategory: subCategoryId,
        materials: materialIds,
        description: descriptions.map((entry) => entry.trim()).filter(Boolean),
        order: Number.isFinite(order) ? order : 99,
        experience,
      };
      const saved = await save(payload as any);
      if (!saved?.id) throw new Error('The brand could not be saved.');

      if (mode === 'create' && pendingImages.length) {
        const result = await uploadService.uploadEntityImages(
          'brands',
          String(saved.id),
          pendingImages.map((pending) => pending.file),
        );
        for (let index = 0; index < result.images.length; index++) {
          const pending = pendingImages[index];
          if (pending?.alt) {
            await uploadService.updateEntityImageAlt('brands', String(saved.id), result.images[index].id, pending.alt);
          }
        }
        const pendingPrimaryIndex = pendingImages.findIndex((pending) => pending.isPrimary);
        if (pendingPrimaryIndex >= 0 && result.images[pendingPrimaryIndex]) {
          await uploadService.setEntityPrimaryImage('brands', String(saved.id), result.images[pendingPrimaryIndex].id);
        }
      }
      toast.push(mode === 'create' ? 'Brand created successfully.' : 'Brand updated successfully.', 'success');
      navigate(`/brands/${saved.id}`);
    } catch (err: any) {
      const message = err?.message || 'Unable to save brand.';
      setErrors({ submit: message });
      toast.push(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const selectedSubcategory = subcategories.find((entry) => String(entry.id) === String(subCategoryId));
  const filteredSubcategories = subcategories.filter((entry) => {
    const categoryId = typeof entry.category === 'object'
      ? String(entry.category.id ?? entry.category._id ?? '')
      : String(entry.category ?? entry.categoryId ?? '');
    const category = categories.find((entryCategory) => String(entryCategory.id) === categoryId);
    const parentName = typeof entry.category === 'object' ? entry.category.name : category?.name;
    return `${entry.name ?? ''} ${entry.slug ?? ''} ${parentName ?? ''}`.toLowerCase().includes(subSearch.toLowerCase());
  });
  const filteredMaterials = materials.filter((entry) => `${entry.name ?? ''} ${entry.slug ?? ''}`.toLowerCase().includes(materialSearch.toLowerCase()));

  if (loading) return <BrandFormState title={mode === 'create' ? 'Create Brand' : 'Edit Brand'} detail="Loading brand data..." />;
  if (mode === 'edit' && (error || !item)) return <BrandFormState title="Brand unavailable" detail={error || 'This brand cannot be edited.'} />;

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span>Admin</span><span>/</span>
        <button type="button" onClick={() => navigate('/brands')} className="hover:text-primary">Brands</button><span>/</span>
        <span className="text-primary">{mode === 'create' ? 'New Brand' : 'Edit Brand'}</span>
      </nav>
      <header className="mb-6 flex items-end justify-between border-b border-divider pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Brand Portfolio</p>
          <h1 className="mt-1 text-3xl font-bold text-charcoal">{mode === 'create' ? 'Create Brand' : `Edit ${item?.name || 'Brand'}`}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage brand content, relationships, and image assets.</p>
        </div>
        <button type="button" onClick={() => navigate('/brands')} className="brand-form-secondary"><ArrowLeft />Back</button>
      </header>

      <form onSubmit={submit} className="space-y-5 pb-28">
        <BrandFormSection title="Basic Information" description="Core brand details used across the admin and public catalog">
          <div className="grid gap-4 md:grid-cols-2">
            <BrandField label="Brand Name" required error={errors.name}>
              <input value={name} onChange={(event) => updateName(event.target.value)} disabled={saving} className="brand-form-input" placeholder="Enter brand name" />
            </BrandField>
            <BrandField label="Slug" required error={errors.slug} help="Lowercase letters, numbers, and hyphen separators">
              <input value={slug} onChange={(event) => { setSlugManuallyEdited(true); setSlug(event.target.value.toLowerCase()); }} disabled={saving} className="brand-form-input font-mono" placeholder="brand-slug" />
            </BrandField>
            <BrandField label="Display Order">
              <input type="number" min="0" value={order} onChange={(event) => setOrder(Number(event.target.value))} disabled={saving} className="brand-form-input" />
            </BrandField>
            <BrandField label="Experience">
              <select value={experience} onChange={(event) => setExperience(event.target.value)} disabled={saving} className="brand-form-input">
                <option value="semi_finished">Semi Finished</option>
                <option value="machine_components">Machine Components</option>
              </select>
            </BrandField>
            <div className="md:col-span-2">
              <div className="mb-2 flex items-end justify-between">
                <label className="brand-form-label">Descriptions</label>
                <button type="button" onClick={addDescription} disabled={saving} className="brand-form-small"><Plus />Add description</button>
              </div>
              <div className="space-y-2">
                {descriptions.map((description, index) => (
                  <div key={index} className="flex gap-2">
                    <textarea rows={3} value={description} onChange={(event) => setDescriptions((current) => current.map((entry, entryIndex) => entryIndex === index ? event.target.value : entry))} disabled={saving} className="brand-form-input resize-y py-3" placeholder={`Description entry ${index + 1}`} />
                    <button type="button" onClick={() => removeDescription(index)} disabled={saving} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50" title="Remove description"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </BrandFormSection>

        <div className="grid gap-5 lg:grid-cols-2">
          <BrandFormSection title="Subcategory" description="Choose the subcategory that owns this brand">
            {errors.subCategory && <p className="mb-2 text-xs font-bold text-red-600">{errors.subCategory}</p>}
            <input value={subSearch} onChange={(event) => setSubSearch(event.target.value)} placeholder="Search subcategory name or slug" className="brand-form-input" />
            {selectedSubcategory && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-primary/30 bg-primary/5 p-3">
                <div><p className="text-sm font-bold text-charcoal">{selectedSubcategory.name}</p><p className="mt-0.5 font-mono text-xs text-primary">/{selectedSubcategory.slug}</p></div>
                <Check className="h-4 w-4 text-primary" />
              </div>
            )}
            <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-divider">
              {filteredSubcategories.map((entry) => {
                const categoryId = typeof entry.category === 'object'
                  ? String(entry.category.id ?? entry.category._id ?? '')
                  : String(entry.category ?? entry.categoryId ?? '');
                const category = categories.find((entryCategory) => String(entryCategory.id) === categoryId);
                const parentName = typeof entry.category === 'object' ? entry.category.name : category?.name;
                const selected = String(entry.id) === subCategoryId;
                return (
                  <button key={entry.id} type="button" onClick={() => setSubCategoryId(String(entry.id))} className={`flex w-full items-center justify-between border-b border-divider px-3 py-3 text-left last:border-b-0 ${selected ? 'bg-primary/5' : 'hover:bg-surface-subtle'}`}>
                    <div className="min-w-0"><p className="truncate text-sm font-bold text-charcoal">{entry.name}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{parentName ? `${parentName} · ` : ''}/{entry.slug}</p></div>
                    {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
              {!filteredSubcategories.length && <p className="p-4 text-center text-sm text-muted-foreground">No subcategories found.</p>}
            </div>
          </BrandFormSection>

          <BrandFormSection title="Associated Materials" description="Select every material associated with this brand">
            <input value={materialSearch} onChange={(event) => setMaterialSearch(event.target.value)} placeholder="Search material name or slug" className="brand-form-input" />
            {materialIds.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {materialIds.map((materialId) => {
                  const material = materials.find((entry) => String(entry.id) === String(materialId));
                  return (
                    <span key={materialId} className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary">
                      {material?.name || material?.slug || materialId}
                      <button type="button" onClick={() => setMaterialIds((current) => current.filter((id) => id !== materialId))} aria-label="Remove material"><X className="h-3.5 w-3.5" /></button>
                    </span>
                  );
                })}
              </div>
            )}
            <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-divider">
              {filteredMaterials.map((entry) => {
                const selected = materialIds.includes(String(entry.id));
                return (
                  <button key={entry.id} type="button" onClick={() => setMaterialIds((current) => selected ? current.filter((id) => id !== String(entry.id)) : [...current, String(entry.id)])} className={`flex w-full items-center justify-between border-b border-divider px-3 py-3 text-left last:border-b-0 ${selected ? 'bg-primary/5' : 'hover:bg-surface-subtle'}`}>
                    <div className="min-w-0"><p className="truncate text-sm font-bold text-charcoal">{entry.name}</p><p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">/{entry.slug}</p></div>
                    {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
              {!filteredMaterials.length && <p className="p-4 text-center text-sm text-muted-foreground">No materials found.</p>}
            </div>
          </BrandFormSection>
        </div>

        <BrandFormSection title="Brand Image Gallery" description={mode === 'edit' ? 'Upload, preview, reorder, delete, and set primary existing images.' : 'Upload multiple images, edit alt text, and choose a primary image.'}>
          {mode === 'edit' ? (
            <div>
              <label className="brand-form-upload">
                <Upload /> Upload images
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={imageBusy} onChange={(event) => void uploadExisting(Array.from(event.target.files || []))} />
              </label>
              {gallery.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {gallery.map((image, index) => {
                    const isPrimary = String(primaryImageId) === String(image.id) || image.isPrimary;
                    return (
                      <div key={image.id} className="overflow-hidden rounded-xl border border-divider bg-white p-2">
                        <button type="button" onClick={() => setPreview(image)} className="relative h-36 w-full overflow-hidden rounded-lg bg-surface-subtle">
                          <img src={resolveAdminAssetUrl(image.url)} alt={image.alt || image.filename} className="h-full w-full object-contain p-2" />
                          {isPrimary && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">PRIMARY</span>}
                        </button>
                        <p className="mt-2 truncate text-xs font-bold text-charcoal" title={image.filename}>{image.filename}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{image.width || 0} × {image.height || 0} · {image.format?.toUpperCase() || 'IMAGE'} · {formatBytes(image.size)}</p>
                        <label className="mt-2 block text-[10px] font-bold uppercase tracking-wider text-primary">Alt text
                          <input defaultValue={image.alt || ''} disabled={imageBusy} maxLength={500} onBlur={(event) => void updateAlt(image.id, event.target.value)} className="brand-form-input mt-1 h-9 text-xs font-normal normal-case tracking-normal" />
                        </label>
                        <div className="mt-2 grid grid-cols-4 gap-1">
                          <BrandIconButton title="Move left" disabled={imageBusy || index === 0} onClick={() => void reorderExisting(index, -1)}><ArrowLeft /></BrandIconButton>
                          <BrandIconButton title="Move right" disabled={imageBusy || index === gallery.length - 1} onClick={() => void reorderExisting(index, 1)}><ArrowRightIcon /></BrandIconButton>
                          <BrandIconButton title="Set primary" disabled={imageBusy} active={isPrimary} onClick={() => void setExistingPrimary(image.id)}><ImageIcon /></BrandIconButton>
                          <BrandIconButton title="Delete" disabled={imageBusy} danger onClick={() => void deleteExisting(image.id)}><Trash2 /></BrandIconButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : <BrandEmpty label="No brand images uploaded" />}
            </div>
          ) : (
            <div>
              <label
                className="brand-form-upload h-28 border-dashed"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); uploadPending(Array.from(event.dataTransfer.files)); }}
              >
                <Upload /> Drag and drop images or browse
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => uploadPending(Array.from(event.target.files || []))} />
              </label>
              {pendingImages.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pendingImages.map((pending, index) => (
                    <div key={`${pending.file.name}-${index}`} className="rounded-xl border border-divider p-2">
                      <button type="button" onClick={() => setPreview(pending)} className="relative h-36 w-full overflow-hidden rounded-lg bg-surface-subtle">
                        <img src={pending.preview} alt={pending.file.name} className="h-full w-full object-contain p-2" />
                        {pending.isPrimary && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">PRIMARY</span>}
                      </button>
                      <p className="mt-2 truncate text-xs font-bold text-charcoal" title={pending.file.name}>{pending.file.name}</p>
                      <input value={pending.alt} placeholder="Alt text" maxLength={500} onChange={(event) => setPendingImages((current) => current.map((image, imageIndex) => imageIndex === index ? { ...image, alt: event.target.value } : image))} className="brand-form-input mt-2 h-9 text-xs" />
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={() => setPendingPrimary(index)} className="brand-form-small flex-1">{pending.isPrimary ? 'Primary' : 'Set primary'}</button>
                        <button type="button" onClick={() => removePending(index)} className="brand-form-small text-red-600"><Trash2 /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <BrandEmpty label="At least one image is recommended" />}
            </div>
          )}
        </BrandFormSection>

        {mode === 'create' && (
          <BrandFormSection title="Final Review" description="Confirm the brand summary before creating the record">
            <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2 lg:grid-cols-4">
              <BrandReview label="Brand Name" value={name || '-'} />
              <BrandReview label="Slug" value={slug ? `/${slug}` : '-'} />
              <BrandReview label="Subcategory" value={selectedSubcategory?.name || '-'} />
              <BrandReview label="Materials" value={String(materialIds.length)} />
              <BrandReview label="Descriptions" value={String(descriptions.filter((entry) => entry.trim()).length)} />
              <BrandReview label="Images" value={String(pendingImages.length)} />
              <BrandReview label="Primary Image" value={pendingImages.find((image) => image.isPrimary)?.file.name || '-'} wide />
            </dl>
          </BrandFormSection>
        )}

        {errors.submit && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{errors.submit}</div>}
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-divider bg-white/95 px-4 py-3 backdrop-blur sm:left-[var(--sidebar-width,0px)]">
          <div className="mx-auto flex max-w-[1500px] justify-end gap-3">
            <button type="button" disabled={saving} onClick={() => navigate('/brands')} className="brand-form-secondary h-11">Cancel</button>
            <button type="submit" disabled={saving || imageBusy} className="brand-form-primary h-11"><Save />{saving ? 'Saving...' : mode === 'create' ? 'Create Brand' : 'Save Changes'}</button>
          </div>
        </div>
      </form>

      {preview && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal/90 p-4" onClick={() => setPreview(null)}>
          <button type="button" aria-label="Close preview" onClick={() => setPreview(null)} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-charcoal"><X /></button>
          <div className="max-h-[90vh] max-w-[90vw]" onClick={(event) => event.stopPropagation()}>
            <img src={'file' in preview ? preview.preview : resolveAdminAssetUrl(preview.url)} alt={'file' in preview ? preview.file.name : preview.alt || preview.filename} className="max-h-[80vh] max-w-[90vw] object-contain" />
          </div>
        </div>
      )}
      <BrandFormStyles />
    </div>
  );
}

function BrandFormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5"><div className="mb-4"><h2 className="text-lg font-bold text-charcoal">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>{children}</section>;
}
function BrandField({ label, required, error, help, children }: { label: string; required?: boolean; error?: string; help?: string; children: React.ReactNode }) {
  return <div><label className="brand-form-label">{label}{required ? ' *' : ''}</label><div className="mt-2">{children}</div>{error && <p className="mt-1 text-xs font-bold text-red-600">{error}</p>}{help && !error && <p className="mt-1 text-xs text-muted-foreground">{help}</p>}</div>;
}
function BrandIconButton({ title, disabled, active, danger, onClick, children }: { title: string; disabled?: boolean; active?: boolean; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" title={title} aria-label={title} disabled={disabled} onClick={onClick} className={`flex h-9 items-center justify-center rounded-lg border text-xs ${danger ? 'border-red-200 text-red-600 hover:bg-red-50' : active ? 'border-primary bg-primary text-white' : 'border-divider text-charcoal hover:border-primary/40'} disabled:opacity-40 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:mx-auto`}>{children}</button>;
}
function BrandEmpty({ label }: { label: string }) { return <div className="mt-4 flex h-28 items-center justify-center rounded-xl border border-dashed border-divider bg-surface-subtle text-sm font-semibold text-muted-foreground">{label}</div>; }
function BrandReview({ label, value, wide }: { label: string; value: unknown; wide?: boolean }) { return <div className={`bg-white p-4 ${wide ? 'sm:col-span-2' : ''}`}><dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-charcoal">{String(value)}</dd></div>; }
function BrandFormState({ title, detail }: { title: string; detail: string }) { return <div className="mx-auto max-w-lg px-4 py-16 text-center"><h1 className="text-xl font-bold text-charcoal">{title}</h1><p className="mt-2 text-sm text-muted-foreground">{detail}</p></div>; }
function ArrowRightIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>; }
function formatBytes(value: unknown) { const bytes = Number(value || 0); if (!bytes) return '0 KB'; if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / (1024 * 1024)).toFixed(2)} MB`; }
function BrandFormStyles() {
  return <style>{`
    .brand-form-input{width:100%;height:2.5rem;border-radius:.75rem;border:1px solid #dde5ea;background:white;padding:0 .75rem;font-size:.875rem;outline:none}
    textarea.brand-form-input{height:auto}.brand-form-input:focus{border-color:#279ECE88;box-shadow:0 0 0 3px #279ECE12}
    .brand-form-label{display:block;font-size:.6875rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#667985}
    .brand-form-primary,.brand-form-secondary,.brand-form-small{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border-radius:.75rem;font-weight:700}
    .brand-form-primary{background:#279ECE;color:white;padding:0 1rem;font-size:.875rem}.brand-form-primary:hover{background:#218bb7}
    .brand-form-secondary{border:1px solid #dde5ea;color:#253746;background:white;padding:0 1rem;font-size:.875rem}.brand-form-secondary:hover{border-color:#279ECE66}
    .brand-form-small{min-height:2.25rem;border:1px solid #dde5ea;background:white;padding:.4rem .65rem;font-size:.75rem}.brand-form-small:hover{border-color:#279ECE66}
    .brand-form-small svg{width:.875rem;height:.875rem}
    .brand-form-upload{display:flex;height:3.5rem;cursor:pointer;align-items:center;justify-content:center;gap:.5rem;border-radius:.75rem;border:1px solid #dde5ea;background:#f8fafb;font-size:.875rem;font-weight:700;color:#279ECE}
    .brand-form-upload input{display:none}.brand-form-upload svg{width:1rem;height:1rem}
  `}</style>;
}

