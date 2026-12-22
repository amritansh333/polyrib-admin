import api from './api';

export type AdminNewsEventPayload = {
  type: 'News' | 'Event';
  title: string;
  slug?: string;
  excerpt?: string;
  body?: string;
  coverImage?: string;
  coverAlt?: string;
  tags?: string[];
  featured?: boolean;
  status?: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  seo?: { metaTitle?: string; metaDescription?: string; keywords?: string[] };
  event?: {
    startDate?: string;
    endDate?: string;
    location?: string;
    country?: string;
    city?: string;
    venue?: string;
    booth?: string;
    eventWebsite?: string;
    registrationUrl?: string;
  };
};

export async function listAdminNewsEvents(params: any) {
  const response = await api.get('/admin/news-events', {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 50,
      type: params.type,
      status: params.status,
      featured: params.featured,
      search: params.search,
      slug: params.slug,
      location: params.location,
      year: params.year,
      sort: params.sort,
    },
  });
  return response.data.data;
}

export async function getAdminEventStats() {
  const response = await api.get('/admin/news-events/stats');
  return response.data.data;
}

export async function getAdminNewsEvent(id: string) {
  const response = await api.get(`/admin/news-events/${id}`);
  return response.data.data;
}

export async function createAdminNewsEvent(payload: AdminNewsEventPayload) {
  const response = await api.post('/admin/news-events', payload);
  return response.data.data;
}

export async function updateAdminNewsEvent(id: string, payload: AdminNewsEventPayload) {
  const response = await api.put(`/admin/news-events/${id}`, payload);
  return response.data.data;
}

export async function deleteAdminNewsEvent(id: string) {
  const response = await api.delete(`/admin/news-events/${id}`);
  return response.data.success;
}

export async function publishAdminNewsEvent(id: string) {
  const response = await api.patch(`/admin/news-events/${id}/publish`);
  return response.data.data;
}

export async function unpublishAdminNewsEvent(id: string) {
  const response = await api.patch(`/admin/news-events/${id}/unpublish`);
  return response.data.data;
}

export async function featureAdminNewsEvent(id: string, featured: boolean) {
  const response = await api.patch(`/admin/news-events/${id}/feature`, { featured });
  return response.data.data;
}

// Tags
export async function listAdminTags() {
  const response = await api.get('/admin/news-events/tags');
  return response.data.data;
}

export async function createAdminTag(payload: {
  name: string;
  slug: string;
  description?: string;
  color?: string;
  active?: boolean;
}) {
  const response = await api.post('/admin/news-events/tags', payload);
  return response.data.data;
}

export async function updateAdminTag(id: string, payload: any) {
  const response = await api.put(`/admin/news-events/tags/${id}`, payload);
  return response.data.data;
}

export async function deleteAdminTag(id: string) {
  const response = await api.delete(`/admin/news-events/tags/${id}`);
  return response.data.success;
}
