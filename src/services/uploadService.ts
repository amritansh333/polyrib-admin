import api from '../lib/api';
import { MissingBackendApiError } from '../lib/api';
import type { EntityImage } from '../types/admin';

export type UploadOptions = {
  resourceKey?: string;
  onUploadProgress?: (progress: number) => void;
};

export type EntityGalleryResult = {
  images: EntityImage[];
  primaryImageId: string | null;
};

export type ImageEntity =
  'products' | 'categories' | 'subcategories' | 'brands' | 'blogs' | 'industries';

export type UploadedAsset = {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  size: number;
};

export type UploadService = {
  uploadImage(file: File, options?: UploadOptions): Promise<UploadedAsset>;
  uploadVideo(file: File, options?: UploadOptions): Promise<UploadedAsset>;
  uploadPdf(file: File, options?: UploadOptions): Promise<UploadedAsset>;
  uploadMultipart(files: File[], options?: UploadOptions): Promise<UploadedAsset[]>;
  uploadEntityImages(
    entity: ImageEntity,
    id: string,
    files: File[],
    options?: UploadOptions
  ): Promise<EntityGalleryResult>;
  deleteEntityImage(entity: ImageEntity, id: string, imageId: string): Promise<EntityGalleryResult>;
  setEntityPrimaryImage(
    entity: ImageEntity,
    id: string,
    imageId: string
  ): Promise<EntityGalleryResult>;
  reorderEntityImages(
    entity: ImageEntity,
    id: string,
    imageIds: string[]
  ): Promise<EntityGalleryResult>;
  getEntityImages(entity: ImageEntity, id: string): Promise<EntityGalleryResult>;
  updateEntityImageAlt(
    entity: ImageEntity,
    id: string,
    imageId: string,
    alt: string
  ): Promise<EntityGalleryResult>;
};

type SingleUploadResponse = {
  filename?: string;
  originalname?: string;
  mimetype?: string;
  size?: number;
  url: string;
};

export const isValidEntityId = (id: string) => /^[a-f\d]{24}$/i.test(id.trim());

function assertEntityId(id: string) {
  if (!isValidEntityId(id)) {
    throw new Error('A valid entity ID is required for image management.');
  }
}

function assertImageId(imageId: string) {
  if (!imageId.trim() || imageId === 'undefined' || imageId === 'null') {
    throw new Error('A valid image ID is required for this operation.');
  }
}

function normalizeUploadFolder(resourceKey?: string) {
  return resourceKey?.replaceAll('|', '').replaceAll(' ', '-') || 'misc';
}

function toUploadedAsset(file: File, payload: SingleUploadResponse): UploadedAsset {
  return {
    id: payload.filename ?? payload.url ?? file.name,
    url: payload.url,
    name: payload.originalname ?? file.name,
    mimeType: payload.mimetype ?? file.type,
    size: payload.size ?? file.size,
  };
}

async function uploadSingle(file: File, options?: UploadOptions) {
  const folder = normalizeUploadFolder(options?.resourceKey);
  const formData = new FormData();
  formData.append('image', file);

  const response = await api.post<{ data: SingleUploadResponse }>(
    '/admin/uploads/single',
    formData,
    {
      params: { folder },
      onUploadProgress(event) {
        if (options?.onUploadProgress && event.total) {
          options.onUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    }
  );

  return toUploadedAsset(file, response.data.data);
}

export const uploadService: UploadService = {
  async getEntityImages(entity, id) {
    assertEntityId(id);
    const response = await api.get<{ data: EntityGalleryResult }>(
      `/admin/${entity}/${encodeURIComponent(id)}/images`
    );
    return response.data.data;
  },
  async uploadImage(file, options) {
    return uploadSingle(file, options);
  },
  async uploadVideo(file, options) {
    const folder = normalizeUploadFolder(options?.resourceKey);
    const formData = new FormData();
    formData.append('video', file);
    const response = await api.post<{ data: SingleUploadResponse }>(
      '/admin/uploads/video',
      formData,
      {
        params: { folder },
        onUploadProgress(event) {
          if (options?.onUploadProgress && event.total) {
            options.onUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      }
    );
    return toUploadedAsset(file, response.data.data);
  },

  async uploadPdf(file, options) {
    return uploadSingle(file, options);
  },

  async uploadMultipart(files, options) {
    const uploads = await Promise.all(files.map((file) => uploadSingle(file, options)));
    return uploads;
  },
  async uploadEntityImages(entity, id, files, options) {
    assertEntityId(id);
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const response = await api.post<{ data: EntityGalleryResult }>(
      `/admin/${entity}/${encodeURIComponent(id)}/images`,
      formData,
      {
        onUploadProgress(event) {
          if (options?.onUploadProgress && event.total) {
            options.onUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      }
    );
    return response.data.data;
  },
  async deleteEntityImage(entity, id, imageId) {
    assertEntityId(id);
    assertImageId(imageId);
    const response = await api.delete<{ data: EntityGalleryResult }>(
      `/admin/${entity}/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`
    );
    return response.data.data;
  },
  async setEntityPrimaryImage(entity, id, imageId) {
    assertEntityId(id);
    assertImageId(imageId);
    const response = await api.patch<{ data: EntityGalleryResult }>(
      `/admin/${entity}/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}/primary`
    );
    return response.data.data;
  },
  async reorderEntityImages(entity, id, imageIds) {
    assertEntityId(id);
    imageIds.forEach(assertImageId);
    const response = await api.patch<{ data: EntityGalleryResult }>(
      `/admin/${entity}/${encodeURIComponent(id)}/images/reorder`,
      {
        imageIds,
      }
    );
    return response.data.data;
  },
  async updateEntityImageAlt(entity, id, imageId, alt) {
    assertEntityId(id);
    assertImageId(imageId);
    const response = await api.patch<{ data: EntityGalleryResult }>(
      `/admin/${entity}/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}/alt`,
      { alt }
    );
    return response.data.data;
  },
};
