import api from './api';
import type { EntityImage } from '../types/admin';

export type BlogPostType = 'Blog' | 'Gallery';
export type BlogPostStatus = 'draft' | 'published';

export type BlogSection = {
  heading: string;
  paragraphs: string[];
  bullets: string[];
};

export type AdminBlogSeo = {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
};

export type AdminBlogListItem = {
  id: string;
  slug: string;
  type: BlogPostType;
  title: string;
  status: 'Published' | 'Draft';
  category: string;
  image: string;
  images: EntityImage[];
  primaryImageId: string | null;
  excerpt: string;
  tags: string[];
  readTime: string;
  readTimeMinutes: number;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
};

export type AdminBlogDetail = AdminBlogListItem & {
  intro: string;
  sections: BlogSection[];
  keyTakeaways: string[];
  galleryImages: string[];
  seo: AdminBlogSeo;
};

export type AdminBlogPayload = {
  title: string;
  slug?: string;
  type: BlogPostType;
  category: string;
  excerpt: string;
  image: string;
  readTimeMinutes: number;
  intro: string;
  tags: string[];
  keyTakeaways: string[];
  sections: BlogSection[];
  galleryImages?: string[];
  status: BlogPostStatus;
  publishedAt?: string;
  seo?: AdminBlogSeo;
};

export type AdminBlogListParams = {
  query?: string;
  type?: string;
  status?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
};

type AdminResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

export async function listAdminBlogs(params: AdminBlogListParams) {
  const response = await api.get<AdminResponse<any[]>>('/admin/blog', {
    params: {
      search: params.query,
      type: params.type,
      status: params.status,
      category: params.category,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
    },
  });
  const raw = response.data.data || [];
  const items: AdminBlogListItem[] = raw.map((row: any) => {
    const images: EntityImage[] = Array.isArray(row.images) ? row.images : [];
    const primary = row.primaryImageId
      ? images.find((image) => image.id === row.primaryImageId)
      : undefined;
    return {
    id: String(row.id ?? row._id ?? ''),
    slug: row.slug ?? '',
    type: (row.type as BlogPostType) ?? 'Blog',
    title: String(row.title ?? row.name ?? ''),
    status: String(row.status ?? '').toLowerCase() === 'published' ? 'Published' : 'Draft',
    category: String(row.category ?? ''),
    // repository transformers sometimes place image on `image` or `size` depending on resource
    image: String(primary?.url ?? images.find((image) => image.isPrimary)?.url ?? row.image ?? ''),
    images,
    primaryImageId: row.primaryImageId ?? null,
    excerpt: String(row.excerpt ?? row.description ?? ''),
    tags: Array.isArray(row.tags) ? row.tags : [],
    readTime: String(
      row.readTime ?? (row.readTimeMinutes ? `${row.readTimeMinutes} min read` : '')
    ),
    readTimeMinutes:
      typeof row.readTimeMinutes === 'number'
        ? row.readTimeMinutes
        : Number(row.readTimeMinutes) || 0,
    publishedAt: String(row.publishedAt ?? ''),
    updatedAt: String(row.updatedAt ?? row.updated_at ?? ''),
    createdAt: String(row.createdAt ?? row.created_at ?? ''),
    };
  });

  return {
    items,
    meta: {
      page: response.data.pagination?.page ?? params.page ?? 1,
      limit: response.data.pagination?.limit ?? params.limit ?? 20,
      total: response.data.pagination?.total ?? items.length,
      pages: response.data.pagination?.pages ?? 1,
    },
  };
}

export async function getAdminBlog(id: string): Promise<AdminBlogDetail> {
  const response = await api.get<AdminResponse<AdminBlogDetail>>(`/admin/blog/${id}`);
  const data = response.data.data as any;
  const images: EntityImage[] = Array.isArray(data.images) ? data.images : [];
  const primary = data.primaryImageId
    ? images.find((image) => image.id === data.primaryImageId)
    : images.find((image) => image.isPrimary);
  return {
    ...data,
    image: String(primary?.url ?? images[0]?.url ?? data.image ?? ''),
    images,
    primaryImageId: data.primaryImageId ?? null,
    galleryImages: Array.isArray(data.galleryImages)
      ? data.galleryImages
      : images.map((image) => image.url),
  } as AdminBlogDetail;
}

export async function createAdminBlog(payload: AdminBlogPayload) {
  const response = await api.post<AdminResponse<AdminBlogDetail>>('/admin/blog', payload);
  return response.data.data;
}

export async function updateAdminBlog(id: string, payload: AdminBlogPayload) {
  const response = await api.put<AdminResponse<AdminBlogDetail>>(`/admin/blog/${id}`, payload);
  return response.data.data;
}

export async function deleteAdminBlog(id: string) {
  const response = await api.delete<AdminResponse<null>>(`/admin/blog/${id}`);
  return response.data.success;
}

export async function publishAdminBlog(id: string) {
  const response = await api.patch<AdminResponse<AdminBlogDetail>>(`/admin/blog/${id}/publish`);
  return response.data.data;
}

export async function unpublishAdminBlog(id: string) {
  const response = await api.patch<AdminResponse<AdminBlogDetail>>(`/admin/blog/${id}/unpublish`);
  return response.data.data;
}

export async function duplicateAdminBlog(id: string) {
  const response = await api.post<AdminResponse<AdminBlogDetail>>(`/admin/blog/${id}/duplicate`);
  return response.data.data;
}

export async function listAdminBlogCategories() {
  const response = await api.get<AdminResponse<string[]>>('/admin/blog/categories');
  return response.data.data;
}
