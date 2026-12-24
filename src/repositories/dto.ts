import type { EntityStatus } from '../types/admin';

export type BackendReferenceDto = {
  _id?: string;
  id?: string | number;
  name?: string;
  slug?: string;
  path?: string | null;
  image?: string | null;
};

export type BackendDownloadDto = {
  label?: string;
  url?: string;
};

export type BackendEntityImageDto = {
  id: string;
  filename?: string;
  url: string;
  alt?: string;
  format?: string;
  mimeType?: string;
  size?: number;
  width?: number;
  height?: number;
  order: number;
  sortOrder?: number;
  isPrimary?: boolean;
  createdAt?: string | null;
};

export type BackendSeoDto = {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  canonicalPath?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
};

export type BackendEntityDto = {
  _id?: string;
  id?: string | number;
  name?: string;
  title?: string;
  slug?: string;
  colour?: string;
  tagline?: string;
  desc?: string[];
  keyProperties?: string[];
  maxTemp?: string;
  minTemp?: string;
  path?: string | null;
  description?: string | string[];
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
    canonicalPath?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    ogType?: string;
    twitterCard?: string;
    twitterTitle?: string;
    twitterDescription?: string;
    twitterImage?: string;
  };
  status?: EntityStatus | string;
  owner?: string;
  assignedTo?: string;
  updatedAt?: string;
  updated_at?: string;
  createdAt?: string;
  created_at?: string;
  category?: string | BackendReferenceDto | null;
  subCategory?: string | BackendReferenceDto | null;
  brand?: string | BackendReferenceDto | null;
  materials?: Array<string | BackendReferenceDto>;
  industries?: Array<string | BackendReferenceDto>;
  material?: string;
  source?: string;
  email?: string;
  phone?: string;
  company?: string;
  region?: string;
  role?: string;
  size?: string;
  downloads?: number | BackendDownloadDto[];
  image?: string | null;
  images?: BackendEntityImageDto[];
  primaryImageId?: string | null;
  order?: number;
  experience?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  technicalCharacteristics?: string[];
  keyFeatures?: string[];
  applications?: string[];
  specifications?: Record<string, unknown>;
  isVisible?: boolean;
  machineComponentData?: {
    description?: string[];
    applications?: string[];
    specifications?: Record<string, unknown>;
    downloads?: BackendDownloadDto[];
    order?: number;
    isVisible?: boolean;
  };

  // Additional optional fields for lead and enquiry DTOs
  firstName?: string;
  lastName?: string;
  fullName?: string;
  submissionId?: string;
  __v?: number;
  downloadCount?: number;
  viewCount?: number;
  companyName?: string;
  mobileNumber?: string;
  productName?: string;
  sourceType?: 'product' | 'resources';
  sourcePage?: string;
  brochureId?: string;
  brochureSlug?: string;
  brochureName?: string;
  downloadHistory?: Array<{
    eventId?: string;
    productId?: string;
    productSlug?: string;
    productName?: string;
    brochureId?: string;
    brochureSlug?: string;
    brochureName?: string;
    downloadedAt?: string;
    sessionId?: string;
    ip?: string;
    userAgent?: string;
    status?: string;
  }>;
  viewHistory?: Array<{
    eventId?: string;
    productId?: string;
    productSlug?: string;
    productName?: string;
    brochureId?: string;
    brochureSlug?: string;
    brochureName?: string;
    viewedAt?: string;
    sessionId?: string;
    ip?: string;
    userAgent?: string;
  }>;
  brochureDownloads?: Array<{
    productId?: string;
    productSlug?: string;
    productName?: string;
    downloadCount?: number;
    downloadedAt?: string;
  }>;
  lastDownloadAt?: string;
  lastDownloadedAt?: string;
  lastViewedAt?: string;
  verifiedAt?: string;
  requirement?: string;
  product?: string;
  notes?: string;
  files?: Array<{
    fileId?: string;
    originalName?: string;
    originalFilename?: string;
    storedName?: string;
    storedFilename?: string;
    mimeType?: string;
    detectedMimeType?: string;
    extension?: string;
    size?: number;
    fileSize?: number;
    relativePath?: string;
    validationStatus?: string;
    scanStatus?: string;
    storageProvider?: string;
    previewAvailable?: boolean;
    canDownload?: boolean;
  }>;
};

export type BackendProductFilterDto = {
  filtersApplied?: {
    category?: string | null;
    material?: string | null;
    industry?: string | null;
    search?: string | null;
  };
  products: BackendEntityDto[];
};

export type BackendProductDetailDto = {
  brand?: BackendEntityDto | null;
  product: BackendEntityDto;
  enquiries?: BackendEntityDto[];
};

export type BackendMaterialDetailDto = {
  material: BackendEntityDto;
  products: BackendEntityDto[];
};

export type BackendBrandBySubcategoryDto = {
  subcategory?: BackendEntityDto;
  brands: BackendEntityDto[];
};

export type BackendMachineComponentCatalogDto = {
  success: boolean;
  message?: string;
  data?: {
    experience?: string;
    sidebar?: unknown[];
    defaultProduct?: string | null;
    products?: Record<string, BackendEntityDto>;
  };
};

export type AuthTokenDto = {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
};
