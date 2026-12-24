export type Brochure = {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  description?: string;
  provider?: 'cloudinary' | string;
  publicId?: string;
  resourceType?: 'raw' | string;
  deliveryType?: 'authenticated' | string;
  originalFilename?: string;
  format?: 'pdf' | string;
  bytes?: number;
  uploadedAt?: string | null;
  isActive: boolean;
  associatedProductCount?: number;
  sha256?: string;
  replacementHistory?: BrochureReplacementHistory[];
  previewPublicId?: string;
  previewUrl?: string;
  createdAt?: string | null;
  updatedAt?: string;
  __v?: number;
  products?: Array<{ _id: string; name: string; slug: string; isVisible?: boolean }>;
};

export type BrochureReplacementHistory = {
  publicId?: string;
  originalFilename?: string;
  bytes?: number;
  sha256?: string;
  replacedAt?: string | null;
  replacedBy?: string;
};

export type BrochureListMeta = {
  page: number;
  limit: number;
  total: number;
  pages: number;
};
