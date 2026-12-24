import type React from 'react';

export type EntityStatus =
  | 'Published'
  | 'Draft'
  | 'Review'
  | 'Archived'
  | 'Active'
  | 'Pending'
  | 'Closed'
  | 'New'
  | 'Contacted'
  | 'In Progress'
  | 'Resolved'
  | 'Quotation In Progress'
  | 'Quotation Sent'
  | 'Converted'
  | 'Under Review'
  | 'Technical Review'
  | 'Quotation Preparation'
  | 'Quotation Sent'
  | 'UNDER_REVIEW'
  | 'QUOTED'
  | 'COMPLETED'
  | 'REJECTED';

export type DrawingRequestFile = {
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
  validationStatus?:
    'Validated' | 'Pending' | 'Rejected' | 'Scanning' | 'Failed' | 'Validation pending';
  scanStatus?: 'Clean' | 'Pending' | 'Rejected' | 'Scanning' | 'Failed';
  storageProvider?: 'cloudinary';
  previewAvailable?: boolean;
  canDownload?: boolean;
};

export type EntityImage = {
  id: string;
  filename: string;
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

export type DataEntity = {
  id: string;
  _id?: string;
  __v?: number;
  submissionId?: string;
  name: string;
  title?: string;
  colour?: string;
  tagline?: string;
  desc?: string[];
  keyProperties?: string[];
  maxTemp?: string;
  minTemp?: string;
  path?: string;
  description: string;
  descriptionArray?: string[];
  status: EntityStatus;
  owner: string;
  updatedAt: string;
  createdAt: string;
  category?: string;
  categoryId?: string;
  categoryName?: string;
  brand?: string;
  brandId?: string;
  material?: string;
  materialIds?: string[];
  industries?: Array<string | { id?: string; name?: string; slug?: string }>;
  industryIds?: string[];
  materials?: Array<string | { id?: string; name?: string; slug?: string }>;
  source?: string;
  slug?: string;
  experience?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  technicalCharacteristics?: string[];
  applications?: string[];
  specifications?: Record<string, unknown>;
  downloads?: number;
  downloadRecords?: Array<{ label?: string; url?: string }>;
  // Backend models often provide ordering and visibility flags
  order?: number;
  isVisible?: boolean;
  // Subcategory relationship
  subCategory?: string | { id?: string; name?: string; slug?: string };
  subCategories?: Array<string | { id?: string; name?: string; slug?: string }>;
  email?: string;
  phone?: string;
  company?: string;
  region?: string;
  role?: string;
  size?: string;
  image?: string;
  images?: EntityImage[];
  primaryImageId?: string | null;
  file?: string;
  files?: DrawingRequestFile[];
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
  notes?: string;

  fullName?: string;
  firstName?: string;
  lastName?: string;
  mobileNumber?: string;
  companyName?: string;
  productId?: string;
  productName?: string;
  productSlug?: string;
  currentRoute?: string;
  sourceType?: 'product' | 'resources';
  sourcePage?: string;
  brochureId?: string;
  brochureSlug?: string;
  brochureName?: string;
  downloadCount?: number;
  viewCount?: number;
  lastDownloadedAt?: string;
  lastViewedAt?: string;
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
    status?: string;
    ip?: string;
    userAgent?: string;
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

  product?: string;
  selectedProducts?: string[];

  requirement?: string;

  verifiedAt?: string;
};

export type ResourceConfig = {
  key: string;
  title: string;
  eyebrow: string;
  description: string;
  basePath: string;
  createPath?: string;
  newLabel?: string;
  searchPlaceholder: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  filters: { label: string; value: string }[];
  formFields?: FormFieldConfig[];
};

export type ResourceSortKey = keyof DataEntity;

export type FormFieldConfig = {
  name:
    | keyof DataEntity
    | 'notes'
    | 'publishedOn'
    | 'featured'
    | 'visibility'
    | 'file'
    | 'image'
    | 'subCategory'
    | 'order';
  label: string;
  type:
    | 'text'
    | 'email'
    | 'tel'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'toggle'
    | 'date'
    | 'file'
    | 'image';
  required?: boolean;
  options?: { label: string; value: string }[];
};

export type SortDirection = 'asc' | 'desc';

export type SortState<T> = {
  key: keyof T;
  direction: SortDirection;
};
