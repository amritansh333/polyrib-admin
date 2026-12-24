import React from 'react';
import { ArrowLeft, ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { uploadService } from '../services/uploadService';
import EntityImageGallery from '../components/EntityImageGallery';
import { brochureApi } from '../features/brochures/services/brochureApi';
import type { Brochure } from '../features/brochures/types/brochure';

type Option = { id: string; name: string; raw?: any };

const tabs = [
  ['basic', 'Basic'],
  ['relationships', 'Relationships'],
  ['content', 'Content'],
  ['specifications', 'Specifications'],
  ['media', 'Images'],
  ['brochure', 'Brochure'],
  ['seo', 'SEO'],
  ['machine', 'Machine Data'],
] as const;

export default function ProductFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error, save } = useResourceItem('products', mode === 'edit' ? id : undefined);
  const [activeTab, setActiveTab] = React.useState<string>('basic');
  const [categories, setCategories] = React.useState<Option[]>([]);
  const [subcategories, setSubcategories] = React.useState<Option[]>([]);
  const [brands, setBrands] = React.useState<Option[]>([]);
  const [materials, setMaterials] = React.useState<Option[]>([]);
  const [industries, setIndustries] = React.useState<Option[]>([]);
  const [brochures, setBrochures] = React.useState<Brochure[]>([]);
  const [pendingImages, setPendingImages] = React.useState<File[]>([]);
  const [slugManual, setSlugManual] = React.useState(mode === 'edit');
  const [saving, setSaving] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [values, setValues] = React.useState<any>({
    name: '',
    slug: '',
    experience: 'semi_finished',
    order: 99,
    category: '',
    subCategory: '',
    brand: '',
    materials: [],
    industries: [],
    isVisible: true,
    path: '',
    brochureId: null,
    description: [],
    keyFeatures: [],
    applications: [],
    downloads: [],
    specifications: {},
    seo: { metaTitle: '', metaDescription: '', keywords: [] },
    machineComponentData: { description: [], applications: [], downloads: [], specifications: {}, order: 99, isVisible: true },
  });

  React.useEffect(() => {
    void Promise.all([
      repository.list('categories', { pageSize: 200 }),
      repository.list('subcategories', { pageSize: 200 }),
      repository.list('brands', { pageSize: 200 }),
      repository.list('materials', { pageSize: 200 }),
      repository.list('industries', { pageSize: 200 }),
      brochureApi.list({ active: true, limit: 200 }),
    ]).then(([categoryResult, subcategoryResult, brandResult, materialResult, industryResult, brochureResult]) => {
      setCategories(categoryResult.rows.map(toOption));
      setSubcategories(subcategoryResult.rows.map(toOption));
      setBrands(brandResult.rows.map(toOption));
      setMaterials(materialResult.rows.map(toOption));
      setIndustries(industryResult.rows.map(toOption));
      setBrochures(Array.isArray(brochureResult) ? brochureResult : []);
    }).catch(() => toast.push('Some product relationship options could not be loaded.', 'error'));
  }, [repository]);

  React.useEffect(() => {
    if (!item) return;
    const product = item as any;
    setValues({
      name: product.name || '',
      slug: product.slug || '',
      experience: product.experience || 'semi_finished',
      order: product.order ?? 99,
      category: referenceId(product.category),
      subCategory: referenceId(product.subCategory),
      brand: referenceId(product.brand),
      materials: referenceIds(product.materials),
      industries: referenceIds(product.industries),
      isVisible: product.isVisible !== false,
      path: product.path || '',
      brochureId: product.brochureId || null,
      description: arrayValue(product.description),
      keyFeatures: arrayValue(product.keyFeatures),
      applications: arrayValue(product.applications),
      downloads: Array.isArray(product.downloadRecords) ? product.downloadRecords : Array.isArray(product.downloads) ? product.downloads : [],
      specifications: isObject(product.specifications) ? product.specifications : {},
      seo: isObject(product.seo) ? { metaTitle: '', metaDescription: '', keywords: [], ...product.seo } : { metaTitle: '', metaDescription: '', keywords: [] },
      machineComponentData: isObject(product.machineComponentData)
        ? {
            description: arrayValue(product.machineComponentData.description),
            applications: arrayValue(product.machineComponentData.applications),
            downloads: Array.isArray(product.machineComponentData.downloads) ? product.machineComponentData.downloads : [],
            specifications: isObject(product.machineComponentData.specifications) ? product.machineComponentData.specifications : {},
            order: product.machineComponentData.order ?? 99,
            isVisible: product.machineComponentData.isVisible !== false,
          }
        : { description: [], applications: [], downloads: [], specifications: {}, order: 99, isVisible: true },
    });
  }, [item]);

  const update = (path: string, value: unknown) => {
    setValues((current: any) => setNested(current, path, value));
  };

  const addArray = (path: string, value: unknown = '') => {
    setValues((current: any) => {
      const list = getNested(current, path);
      return setNested(current, path, [...(Array.isArray(list) ? list : []), value]);
    });
  };

  const removeArray = (path: string, index: number) => {
    setValues((current: any) => {
      const list = getNested(current, path);
      return setNested(current, path, (Array.isArray(list) ? list : []).filter((_: unknown, i: number) => i !== index));
    });
  };

  const moveArray = (path: string, index: number, direction: -1 | 1) => {
    setValues((current: any) => {
      const list = [...(getNested(current, path) as unknown[])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return current;
      [list[index], list[target]] = [list[target], list[index]];
      return setNested(current, path, list);
    });
  };

  const setArrayItem = (path: string, index: number, value: unknown) => {
    setValues((current: any) => {
      const list = [...(getNested(current, path) as unknown[])];
      list[index] = value;
      return setNested(current, path, list);
    });
  };

  const toggleId = (path: 'materials' | 'industries', id: string) => {
    setValues((current: any) => {
      const list = Array.isArray(current[path]) ? [...current[path]] : [];
      return { ...current, [path]: list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id] };
    });
  };

  const availableSubcategories = subcategories.filter((entry) => {
    if (!values.category) return true;
    const parent = referenceId(entry.raw?.category);
    return parent ? parent === values.category : true;
  });
  const availableBrands = brands.filter((entry) => {
    if (!values.subCategory) return true;
    const parent = referenceId(entry.raw?.subCategory);
    return parent ? parent === values.subCategory : true;
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!values.name.trim()) nextErrors.name = 'Product name is required.';
    if (!values.slug.trim()) nextErrors.slug = 'Slug is required.';
    if (!values.experience) nextErrors.experience = 'Experience type is required.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setActiveTab('basic');
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        name: values.name.trim(),
        slug: values.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        experience: values.experience,
        order: Number(values.order ?? 99),
        category: values.category || null,
        subCategory: values.subCategory || null,
        brand: values.brand || null,
        materials: values.materials.filter(Boolean),
        industries: values.industries.filter(Boolean),
        isVisible: Boolean(values.isVisible),
        path: values.path.trim() || undefined,
        brochureId: values.brochureId || null,
        description: values.description.map((entry: string) => entry.trim()).filter(Boolean),
        keyFeatures: values.keyFeatures.map((entry: string) => entry.trim()).filter(Boolean),
        applications: values.applications.map((entry: string) => entry.trim()).filter(Boolean),
        downloads: values.downloads.filter((entry: any) => entry && (entry.label || entry.url)),
        specifications: values.specifications,
        seo: values.seo,
        machineComponentData: {
          description: values.machineComponentData.description.map((entry: string) => entry.trim()).filter(Boolean),
          applications: values.machineComponentData.applications.map((entry: string) => entry.trim()).filter(Boolean),
          downloads: values.machineComponentData.downloads.filter((entry: any) => entry && (entry.label || entry.url)),
          specifications: values.machineComponentData.specifications,
          order: Number(values.machineComponentData.order ?? 99),
          isVisible: Boolean(values.machineComponentData.isVisible),
        },
      };

      const saved = await save(payload);
      if (mode === 'create' && pendingImages.length && saved?.id) {
        await uploadService.uploadEntityImages('products', String(saved.id), pendingImages);
      }
      toast.push(mode === 'create' ? 'Product created.' : 'Product updated.', 'success');
      navigate('/products');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'edit' && loading) {
    return <div className="mx-auto max-w-[1500px] px-6 py-8"><div className="h-20 animate-pulse rounded-2xl bg-surface-subtle" /><div className="mt-5 h-[600px] animate-pulse rounded-2xl border border-divider bg-white" /></div>;
  }
  if (mode === 'edit' && (error || !item)) {
    return <div className="mx-auto max-w-xl px-6 py-16 text-center"><h1 className="text-xl font-bold text-charcoal">Product unavailable</h1><p className="mt-2 text-sm text-muted-foreground">{error || 'This product cannot be edited.'}</p></div>;
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-5 flex items-end justify-between gap-4 border-b border-divider pb-5">
        <div>
          <button type="button" onClick={() => navigate('/products')} className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"><ArrowLeft className="h-4 w-4" /> Back to Products</button>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Product Catalog</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-charcoal">{mode === 'create' ? 'Create Product' : `Edit ${values.name || 'Product'}`}</h1>
        </div>
        <ExperienceBadge value={values.experience} />
      </header>

      <form onSubmit={submit}>
        <div className="mb-4 overflow-x-auto rounded-2xl border border-divider bg-white p-1.5">
          <div className="flex min-w-max gap-1">
            {tabs.map(([key, label]) => (
              <button key={key} type="button" onClick={() => setActiveTab(key)} className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${activeTab === key ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:bg-surface-subtle hover:text-charcoal'}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-divider bg-white shadow-sm">
          {activeTab === 'basic' && (
            <FormSection title="Basic Information" description="Define the product identity, experience, publication state, and display order.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Product Name" error={fieldErrors.name}>
                  <input value={values.name} onChange={(event) => {
                    const name = event.target.value;
                    setValues((current: any) => ({ ...current, name, slug: slugManual ? current.slug : slugify(name) }));
                  }} className="form-input" />
                </Field>
                <Field label="Slug" error={fieldErrors.slug}>
                  <input value={values.slug} onFocus={() => setSlugManual(true)} onChange={(event) => { setSlugManual(true); update('slug', event.target.value); }} className="form-input font-mono" />
                </Field>
                <Field label="Experience Type" error={fieldErrors.experience}>
                  <select value={values.experience} onChange={(event) => update('experience', event.target.value)} className="form-input">
                    <option value="semi_finished">Semi-Finished Product</option>
                    <option value="machine_components">Machine Component</option>
                  </select>
                </Field>
                <Field label="Display Order">
                  <input type="number" min="0" value={values.order} onChange={(event) => update('order', Number(event.target.value))} className="form-input" />
                </Field>
                <Field label="Product Path">
                  <input value={values.path} onChange={(event) => update('path', event.target.value)} className="form-input font-mono" placeholder="/products/category/subcategory/product" />
                </Field>
                <Field label="Visibility">
                  <div className="flex h-[42px] items-center gap-2"><ToggleButton active={values.isVisible} onClick={() => update('isVisible', true)}>Visible</ToggleButton><ToggleButton active={!values.isVisible} onClick={() => update('isVisible', false)}>Hidden</ToggleButton></div>
                </Field>
              </div>
            </FormSection>
          )}

          {activeTab === 'relationships' && (
            <FormSection title="Relationships" description="Select existing catalog entities. Category filters subcategories and subcategory filters brands.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Category"><select value={values.category} onChange={(event) => setValues((current: any) => ({ ...current, category: event.target.value, subCategory: '', brand: '' }))} className="form-input"><option value="">No category</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
                <Field label="Subcategory"><select value={values.subCategory} onChange={(event) => setValues((current: any) => ({ ...current, subCategory: event.target.value, brand: '' }))} className="form-input"><option value="">No subcategory</option>{availableSubcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
                <Field label="Brand"><select value={values.brand} onChange={(event) => update('brand', event.target.value)} className="form-input"><option value="">No brand</option>{availableBrands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
              </div>
              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <MultiSelect label="Materials" options={materials} selected={values.materials} onToggle={(id) => toggleId('materials', id)} />
                <MultiSelect label="Industries" options={industries} selected={values.industries} onToggle={(id) => toggleId('industries', id)} />
              </div>
            </FormSection>
          )}

          {activeTab === 'content' && (
            <FormSection title="Description, Features & Applications" description="Add ordered entries for the product description and marketing content.">
              <DynamicTextEditor title="Description Paragraphs" path="description" values={values.description} add={addArray} remove={removeArray} move={moveArray} update={(index, value) => setArrayItem('description', index, value)} textarea />
              <div className="mt-7"><DynamicTextEditor title="Key Features" path="keyFeatures" values={values.keyFeatures} add={addArray} remove={removeArray} move={moveArray} update={(index, value) => setArrayItem('keyFeatures', index, value)} /></div>
              <div className="mt-7"><DynamicTextEditor title="Applications" path="applications" values={values.applications} add={addArray} remove={removeArray} move={moveArray} update={(index, value) => setArrayItem('applications', index, value)} /></div>
              <div className="mt-7"><DownloadEditor title="Product Downloads" values={values.downloads} onChange={(list) => update('downloads', list)} /></div>
            </FormSection>
          )}

          {activeTab === 'specifications' && (
            <FormSection title="Technical Specifications" description="Specifications are stored dynamically. Use the appropriate value type for strings, numbers, booleans, arrays, or JSON objects.">
              <DynamicSpecificationEditor values={values.specifications} onChange={(next) => update('specifications', next)} />
            </FormSection>
          )}

          {activeTab === 'media' && (
            <FormSection title="Product Image Gallery" description="Upload images, edit alt text, reorder galleries, and select the primary image.">
              <EntityImageGallery entity="products" entityId={mode === 'edit' && item ? String(item.id) : undefined} images={mode === 'edit' && item ? (item as any).images || [] : []} primaryImageId={mode === 'edit' && item ? (item as any).primaryImageId : null} onPendingFiles={setPendingImages} />
            </FormSection>
          )}

          {activeTab === 'brochure' && (
            <FormSection title="Associated Brochure" description="Associate an existing active brochure. Uploading a brochure is managed separately in the Brochure module.">
              <Field label="Brochure"><select value={values.brochureId || ''} onChange={(event) => update('brochureId', event.target.value || null)} className="form-input"><option value="">No brochure</option>{brochures.map((brochure) => <option key={brochure.id} value={brochure.id}>{brochure.name}</option>)}</select></Field>
              {values.brochureId && <p className="mt-3 text-xs text-muted-foreground">Brochure ID: <span className="font-mono text-charcoal">{values.brochureId}</span></p>}
            </FormSection>
          )}

          {activeTab === 'seo' && (
            <FormSection title="SEO" description="Optimize search result presentation and manage additional metadata returned by the backend.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label={`Meta Title · ${String(values.seo.metaTitle || '').length}/60`}><input value={values.seo.metaTitle || ''} onChange={(event) => update('seo.metaTitle', event.target.value)} maxLength={120} className="form-input" /></Field>
                <div />
                <Field label={`Meta Description · ${String(values.seo.metaDescription || '').length}/160`}><textarea value={values.seo.metaDescription || ''} onChange={(event) => update('seo.metaDescription', event.target.value)} maxLength={300} rows={4} className="form-input resize-none" /></Field>
                <div className="rounded-2xl border border-divider bg-surface-raised p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Search Preview</p><p className="mt-3 truncate text-lg font-medium text-blue-800">{values.seo.metaTitle || values.name || 'Product title'}</p><p className="mt-1 text-xs text-emerald-700">khannapolyrib.com/products/{values.slug || 'product'}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-charcoal-light">{values.seo.metaDescription || 'Add a concise meta description for this product.'}</p></div>
              </div>
              <DynamicTextEditor title="SEO Keywords" path="seo.keywords" values={values.seo.keywords || []} add={addArray} remove={removeArray} move={moveArray} update={(index, value) => setArrayItem('seo.keywords', index, value)} />
              <div className="mt-7">
                <DynamicSpecificationEditor
                  title="Additional SEO Fields"
                  values={Object.fromEntries(Object.entries(values.seo).filter(([key]) => !['metaTitle', 'metaDescription', 'keywords'].includes(key)))}
                  onChange={(extra) => update('seo', { metaTitle: values.seo.metaTitle || '', metaDescription: values.seo.metaDescription || '', keywords: values.seo.keywords || [], ...extra })}
                />
              </div>
            </FormSection>
          )}

          {activeTab === 'machine' && (
            <FormSection title="Machine Component Data" description="This independent object is preserved when switching experiences or editing a semi-finished product.">
              {values.experience === 'semi_finished' && <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">This section is hidden from semi-finished workflows, but all existing values remain saved.</p>}
              <div className={values.experience === 'semi_finished' ? 'pointer-events-none opacity-60' : ''}>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Machine Component Order"><input type="number" min="0" value={values.machineComponentData.order} onChange={(event) => update('machineComponentData.order', Number(event.target.value))} className="form-input" /></Field>
                  <Field label="Machine Component Visibility"><div className="flex h-[42px] items-center gap-2"><ToggleButton active={values.machineComponentData.isVisible} onClick={() => update('machineComponentData.isVisible', true)}>Visible</ToggleButton><ToggleButton active={!values.machineComponentData.isVisible} onClick={() => update('machineComponentData.isVisible', false)}>Hidden</ToggleButton></div></Field>
                </div>
                <div className="mt-6"><DynamicTextEditor title="Machine Component Description" path="machineComponentData.description" values={values.machineComponentData.description} add={addArray} remove={removeArray} move={moveArray} update={(index, value) => setArrayItem('machineComponentData.description', index, value)} textarea /></div>
                <div className="mt-6"><DynamicTextEditor title="Machine Component Applications" path="machineComponentData.applications" values={values.machineComponentData.applications} add={addArray} remove={removeArray} move={moveArray} update={(index, value) => setArrayItem('machineComponentData.applications', index, value)} /></div>
                <div className="mt-6"><DownloadEditor title="Machine Component Downloads" values={values.machineComponentData.downloads} onChange={(list) => update('machineComponentData.downloads', list)} /></div>
                <div className="mt-6"><DynamicSpecificationEditor title="Machine Component Specifications" values={values.machineComponentData.specifications} onChange={(next) => update('machineComponentData.specifications', next)} /></div>
              </div>
            </FormSection>
          )}

          <footer className="flex justify-end gap-3 border-t border-divider px-5 py-4">
            <button type="button" onClick={() => navigate('/products')} className="h-10 rounded-xl border border-divider px-4 text-sm font-bold text-charcoal">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save Product'}</button>
          </footer>
        </div>
      </form>
    </div>
  );
}

function FormSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section><header className="border-b border-divider px-5 py-4"><h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{description}</p></header><div className="p-5">{children}</div></section>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>{children}{error && <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}</label>;
}

function ToggleButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`h-9 rounded-xl px-3 text-sm font-bold ${active ? 'bg-primary text-white' : 'border border-divider text-charcoal'}`}>{children}</button>;
}

function ExperienceBadge({ value }: { value: unknown }) {
  const machine = value === 'machine_components';
  return <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${machine ? 'bg-violet-100 text-violet-800' : 'bg-cyan-100 text-cyan-800'}`}>{machine ? 'Machine Components' : 'Semi-Finished'}</span>;
}

function MultiSelect({ label, options, selected, onToggle }: { label: string; options: Option[]; selected: string[]; onToggle: (id: string) => void }) {
  return <div><p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><div className="max-h-52 overflow-y-auto rounded-2xl border border-divider p-2">{options.length ? options.map((option) => {
    const checked = selected.includes(option.id);
    return <label key={option.id} className={`mb-1 flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm ${checked ? 'bg-primary/10 text-primary' : 'text-charcoal hover:bg-surface-subtle'}`}><input type="checkbox" checked={checked} onChange={() => onToggle(option.id)} className="accent-primary" /><span className="font-semibold">{option.name}</span></label>;
  }) : <p className="p-3 text-sm text-muted-foreground">No options available.</p>}</div></div>;
}

function DynamicTextEditor({ title, values, add, remove, move, update, textarea = false, emptyLabel }: { title: string; path?: string; values: string[]; add: (path: string, value?: unknown) => void; remove: (path: string, index: number) => void; move: (path: string, index: number, direction: -1 | 1) => void; update: (index: number, value: string) => void; textarea?: boolean; emptyLabel?: string }) {
  const path = title === 'Description Paragraphs' ? 'description' : title === 'Key Features' ? 'keyFeatures' : title === 'Applications' ? 'applications' : title === 'SEO Keywords' ? 'seo.keywords' : title === 'Machine Component Description' ? 'machineComponentData.description' : title === 'Machine Component Applications' ? 'machineComponentData.applications' : '_unused';
  return <div><div className="mb-2 flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{title}</p><button type="button" disabled={path === '_unused'} onClick={() => add(path, '')} className="inline-flex h-8 items-center gap-1 rounded-lg border border-divider px-2.5 text-xs font-bold text-primary disabled:opacity-40"><Plus className="h-3.5 w-3.5" /> Add</button></div>{emptyLabel ? <p className="rounded-xl border border-dashed border-divider px-4 py-5 text-sm text-muted-foreground">{emptyLabel}</p> : values.length ? <div className="space-y-2">{values.map((value, index) => <div key={index} className="flex gap-2">{textarea ? <textarea rows={3} value={value} onChange={(event) => update(index, event.target.value)} className="form-input flex-1 resize-y" /> : <input value={value} onChange={(event) => update(index, event.target.value)} className="form-input flex-1" />}<div className="flex shrink-0 gap-1"><button type="button" disabled={index === 0} onClick={() => move(path, index, -1)} className="h-9 w-9 rounded-lg border border-divider disabled:opacity-30" title="Move up"><ArrowUp className="mx-auto h-4 w-4" /></button><button type="button" disabled={index === values.length - 1} onClick={() => move(path, index, 1)} className="h-9 w-9 rounded-lg border border-divider disabled:opacity-30" title="Move down"><ArrowDown className="mx-auto h-4 w-4" /></button><button type="button" onClick={() => remove(path, index)} className="h-9 w-9 rounded-lg border border-red-200 text-red-600" title="Remove"><Trash2 className="mx-auto h-4 w-4" /></button></div></div>)}</div> : <p className="rounded-xl border border-dashed border-divider px-4 py-5 text-sm text-muted-foreground">No entries.</p>}</div>;
}

function DownloadEditor({ title, values, onChange }: { title: string; values: any[]; onChange: (values: any[]) => void }) {
  const list = Array.isArray(values) ? values : [];
  return <div><div className="mb-2 flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{title}</p><button type="button" onClick={() => onChange([...list, { label: '', url: '' }])} className="inline-flex h-8 items-center gap-1 rounded-lg border border-divider px-2.5 text-xs font-bold text-primary"><Plus className="h-3.5 w-3.5" /> Add</button></div>{list.length ? <div className="space-y-2">{list.map((download, index) => <div key={index} className="grid gap-2 rounded-xl border border-divider p-3 md:grid-cols-[1fr_1fr_auto]"><input value={download.label || ''} onChange={(event) => onChange(list.map((entry, i) => i === index ? { ...entry, label: event.target.value } : entry))} placeholder="Download label" className="form-input" /><input value={download.url || ''} onChange={(event) => onChange(list.map((entry, i) => i === index ? { ...entry, url: event.target.value } : entry))} placeholder="https://..." className="form-input" /><button type="button" onClick={() => onChange(list.filter((_, i) => i !== index))} className="h-10 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-600">Remove</button></div>)}</div> : <p className="rounded-xl border border-dashed border-divider px-4 py-5 text-sm text-muted-foreground">No downloads.</p>}</div>;
}

function DynamicSpecificationEditor({ title = 'Specifications', values, onChange }: { title?: string; values: Record<string, unknown>; onChange: (value: Record<string, unknown>) => void }) {
  const entries = Object.entries(values || {});
  const add = () => onChange({ ...values, [`field_${entries.length + 1}`]: '' });
  const rename = (oldKey: string, newKey: string) => {
    if (!newKey || newKey === oldKey) return;
    const next: Record<string, unknown> = {};
    Object.entries(values).forEach(([key, value]) => { next[key === oldKey ? newKey : key] = value; });
    onChange(next);
  };
  const remove = (key: string) => { const next = { ...values }; delete next[key]; onChange(next); };
  const setValue = (key: string, type: 'string' | 'number' | 'boolean' | 'array' | 'object', raw: string) => {
    let value: unknown = raw;
    try {
      if (type === 'number') value = raw === '' ? '' : Number(raw);
      if (type === 'boolean') value = raw === 'true';
      if (type === 'array') value = raw.trim() ? JSON.parse(raw) : [];
      if (type === 'object') value = raw.trim() ? JSON.parse(raw) : {};
    } catch {
      value = raw;
    }
    onChange({ ...values, [key]: value });
  };
  const inferredType = (value: unknown): 'string' | 'number' | 'boolean' | 'array' | 'object' => {
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (isObject(value)) return 'object';
    return 'string';
  };
  const valueText = (value: unknown) => Array.isArray(value) || isObject(value) ? JSON.stringify(value, null, 2) : typeof value === 'boolean' ? String(value) : String(value ?? '');
  return <div><div className="mb-3 flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{title}</p><button type="button" onClick={add} className="inline-flex h-8 items-center gap-1 rounded-lg border border-divider px-2.5 text-xs font-bold text-primary"><Plus className="h-3.5 w-3.5" /> Add field</button></div>{entries.length ? <div className="space-y-3">{entries.map(([key, value]) => {
    const type = inferredType(value);
    return <div key={key} className="grid gap-2 rounded-xl border border-divider p-3 lg:grid-cols-[minmax(150px,.7fr)_150px_minmax(220px,1.4fr)_auto]"><input defaultValue={key} onBlur={(event) => rename(key, event.target.value)} className="form-input" aria-label="Specification field name" /><select value={type} onChange={(event) => setValue(key, event.target.value as any, valueText(value))} className="form-input"><option value="string">Text</option><option value="number">Number</option><option value="boolean">Boolean</option><option value="array">Array / JSON</option><option value="object">Object / JSON</option></select>{type === 'boolean' ? <select value={String(value)} onChange={(event) => setValue(key, 'boolean', event.target.value)} className="form-input"><option value="true">True</option><option value="false">False</option></select> : type === 'array' || type === 'object' ? <textarea value={valueText(value)} onChange={(event) => setValue(key, type, event.target.value)} rows={3} className="form-input resize-y font-mono text-xs" /> : <input type={type === 'number' ? 'number' : 'text'} value={valueText(value)} onChange={(event) => setValue(key, type, event.target.value)} className="form-input" />}<button type="button" onClick={() => remove(key)} className="h-10 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-600">Remove</button></div>;
  })}</div> : <p className="rounded-xl border border-dashed border-divider px-4 py-6 text-center text-sm text-muted-foreground">No specifications.</p>}</div>;
}

function toOption(row: any): Option {
  return { id: String(row.id || row._id || ''), name: String(row.name || row.slug || row.id || ''), raw: row };
}
function referenceId(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (isObject(value)) return String((value as any).id || (value as any)._id || '');
  return '';
}
function referenceIds(values: unknown): string[] {
  return Array.isArray(values) ? values.map(referenceId).filter(Boolean) : [];
}
function arrayValue(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((entry) => entry !== null && entry !== undefined).map(String);
  if (typeof value === 'string' && value.trim()) return [value];
  return [];
}
function isObject(value: unknown): value is Record<string, unknown> { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
function getNested(source: any, path: string): unknown {
  return path.split('.').reduce((target, key) => target?.[key], source);
}
function setNested(source: any, path: string, value: unknown): any {
  const next = Array.isArray(source) ? [...source] : { ...source };
  const parts = path.split('.');
  let target: any = next;
  for (let index = 0; index < parts.length - 1; index += 1) {
    const key = parts[index];
    target[key] = Array.isArray(target[key]) ? [...target[key]] : { ...(target[key] || {}) };
    target = target[key];
  }
  target[parts[parts.length - 1]] = value;
  return next;
}
function slugify(value: string) {
  return value.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
}
