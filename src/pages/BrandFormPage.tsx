import React from 'react';
import { Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import DashboardCard from '../components/DashboardCard';
import Button from '../components/Button';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { FieldRenderer, type FormErrors, type FormValues } from '../components/FormFields';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { uploadService } from '../services/uploadService';
import type { DataEntity, FormFieldConfig } from '../types/admin';
import EntityImageGallery from '../components/EntityImageGallery';

export default function BrandFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const repository = useRepository();
  const { item, loading, error, save } = useResourceItem(
    'brands',
    mode === 'edit' ? id : undefined
  );
  const [subcategories, setSubcategories] = React.useState<DataEntity[]>([]);
  const [materials, setMaterials] = React.useState<DataEntity[]>([]);
  const [materialIds, setMaterialIds] = React.useState<string[]>([]);
  const [values, setValues] = React.useState<FormValues>({
    name: '',
    slug: '',
    subCategory: '',
    image: null,
    description: '',
    order: '99',
    experience: 'semi_finished',
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [saving, setSaving] = React.useState(false);
  const [pendingImages, setPendingImages] = React.useState<File[]>([]);

  React.useEffect(() => {
    if (item) {
      setValues((current) => ({
        ...current,
        name: item.name ?? '',
        slug: item.slug ?? '',
        description: item.description ?? '',
        order: String((item as any).order ?? 99),
        subCategory: typeof item.subCategory === 'object'
          ? String((item.subCategory as any).id ?? (item.subCategory as any)._id ?? '')
          : String(item.subCategory ?? ''),
        experience: (item as any).experience ?? 'semi_finished',
      }));
      setMaterialIds(
        Array.isArray((item as any).materials)
          ? (item as any).materials
              .map((material: any) =>
                typeof material === 'object'
                  ? String(material.id ?? material._id ?? '')
                  : String(material)
              )
              .filter(Boolean)
          : []
      );
    }
  }, [item]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [list, materialList] = await Promise.all([
          repository.list('subcategories', { pageSize: 200 }),
          repository.list('materials', { pageSize: 200 }),
        ]);
        if (!active) return;
        setSubcategories(list.rows ?? []);
        setMaterials(materialList.rows ?? []);
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [repository]);

  const fields: FormFieldConfig[] = [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    {
      name: 'subCategory',
      label: 'Subcategory',
      type: 'select',
      required: true,
      options: subcategories.map((s) => ({ label: s.name, value: s.id })),
    },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'image', label: 'Primary Image', type: 'image' },
    { name: 'order', label: 'Order', type: 'text' },
    { name: 'experience', label: 'Experience', type: 'select', required: true, options: [
      { label: 'Semi Finished', value: 'semi_finished' },
      { label: 'Machine Components', value: 'machine_components' },
    ] },
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    if (!values.name) nextErrors.name = 'Name is required.';
    if (!values.slug) nextErrors.slug = 'Slug is required.';
    if (!values.subCategory) nextErrors.subCategory = 'Subcategory is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const entity: DataEntity = {
        id: item?.id ?? '',
        name: String(values.name ?? ''),
        slug: String(values.slug ?? ''),
        description: String(values.description ?? ''),
        order: Number(String(values.order ?? '99')),
        // backend expects subCategory ObjectId field
        subCategory: String(values.subCategory ?? ''),
        experience: String(values.experience ?? 'semi_finished'),
        materials: materialIds,
      } as any;

      const created = await save(entity);
      if (mode === 'create' && pendingImages.length > 0 && created?.id) {
        await uploadService.uploadEntityImages('brands', String(created.id), pendingImages);
        setPendingImages([]);
      }
      toast.push('Brand saved successfully.', 'success');
      navigate('/brands');
    } catch (err: any) {
      toast.push(err?.message ?? 'Unable to save brand.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Brand Portfolio"
        title={mode === 'create' ? 'New Brand' : `Edit ${item?.name ?? 'Brand'}`}
        description="Maintain brand family records."
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/brands', label: 'Brands' },
          {
            to: mode === 'create' ? '/brands/new' : `/brands/${id}/edit`,
            label: mode === 'create' ? 'New' : 'Edit',
          },
        ]}
        meta={<div />}
      />

      <PageContainer>
        {((mode === 'edit' && item) || mode === 'create') && (
          <DashboardCard title="Image Gallery">
            <EntityImageGallery
              entity="brands"
              entityId={mode === 'edit' && item ? String(item.id) : undefined}
              images={mode === 'edit' && item ? (item as any).images || [] : []}
              primaryImageId={mode === 'edit' && item ? (item as any).primaryImageId : null}
              onPendingFiles={setPendingImages}
            />
          </DashboardCard>
        )}
        <DashboardCard title="Brand Details">
          {loading ? (
            <LoadingSkeleton className="h-40 w-full" />
          ) : mode === 'edit' && (error || !item) ? (
            <EmptyState
              title="Brand unavailable"
              description={error ?? 'This brand cannot be edited.'}
            />
          ) : (
            <form onSubmit={submit} className="space-y-6">
              <div className="grid gap-5 md:grid-cols-2">
                {fields.map((field) => (
                  <div
                    key={String(field.name)}
                    className={field.type === 'textarea' ? 'md:col-span-2' : undefined}
                  >
                    <FieldRenderer
                      field={field}
                      value={(values as any)[String(field.name)]}
                      error={(errors as any)[String(field.name)]}
                      disabled={saving}
                      onChange={(name, value) => setValues((cur) => ({ ...cur, [name]: value }))}
                    />
                  </div>
                ))}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Materials
                </label>
                <select
                  className="mt-2 block w-full rounded-2xl border border-divider bg-white px-3 py-2"
                  value=""
                  onChange={(event) => {
                    const id = event.target.value;
                    if (id && !materialIds.includes(id)) {
                      setMaterialIds((current) => [...current, id]);
                    }
                  }}
                >
                  <option value="">Add material</option>
                  {materials.map((material) => (
                    <option key={material.id} value={material.id}>
                      {material.name || material.slug || material.id}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex flex-wrap gap-2">
                  {materialIds.map((materialId) => {
                    const material = materials.find((entry) => entry.id === materialId);
                    return (
                      <span key={materialId} className="inline-flex items-center gap-2 rounded-full border border-divider px-3 py-1 text-xs">
                        {material?.name || material?.slug || materialId}
                        <button type="button" className="text-red-600" onClick={() =>
                          setMaterialIds((current) => current.filter((id) => id !== materialId))
                        }>×</button>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-divider pt-4">
                <Button type="button" variant="outline" onClick={() => navigate('/brands')}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  <Save />
                  {saving ? 'Saving...' : 'Save Brand'}
                </Button>
              </div>
            </form>
          )}
        </DashboardCard>
      </PageContainer>
    </>
  );
}
