export type DashboardSeriesPoint = {
  date: string;
  count: number;
  records?: Array<{
    eventId?: string;
    leadId?: string;
    customerName?: string;
    email?: string;
    companyName?: string;
    productName?: string;
    productSlug?: string;
    status?: string;
    timestamp?: string;
  }>;
};

export type DashboardProduct = {
  _id?: string;
  id?: string;
  name?: string;
  slug?: string;
  experience?: string;
  isVisible?: boolean;
  status?: string;
  category?: string | { _id?: string; id?: string; name?: string; slug?: string };
  subCategory?: string | { _id?: string; id?: string; name?: string; slug?: string };
  brand?: string | { _id?: string; id?: string; name?: string; slug?: string };
  categoryName?: string;
  subCategoryName?: string;
  brandName?: string;
  primaryImageId?: string;
  images?: Array<{ id?: string; url?: string; alt?: string; isPrimary?: boolean }>;
  createdAt?: string;
  updatedAt?: string;
};

export type DashboardLead = {
  _id?: string;
  id?: string;
  submissionId?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  email?: string;
  mobileNumber?: string;
  productName?: string;
  brochureName?: string;
  sourceType?: string;
  sourcePage?: string;
  status?: string;
  downloadCount?: number;
  viewCount?: number;
  verifiedAt?: string;
  lastDownloadedAt?: string;
  lastViewedAt?: string;
  createdAt?: string;
};

export type DashboardDownload = {
  eventId?: string;
  leadId?: string;
  customerName?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  email?: string;
  mobileNumber?: string;
  productId?: string;
  productSlug?: string;
  productName?: string;
  brochureName?: string;
  downloadedAt?: string;
  sessionId?: string;
  status?: string;
};

export type DashboardActivity = {
  id: string;
  type: string;
  category: string;
  title: string;
  entityName?: string;
  description?: string;
  timestamp?: string;
  adminName?: string;
  link?: string;
};

export type DashboardPayload = {
  counts: Record<string, number>;
  latestProducts: DashboardProduct[];
  latestLeads: DashboardLead[];
  latestDownloads: DashboardDownload[];
  latestViews?: unknown[];
  recentActivity: DashboardActivity[];
  brochureAnalytics: {
    granularity: 'day' | 'month';
    views: DashboardSeriesPoint[];
    downloads: DashboardSeriesPoint[];
  };
  verifiedLeads: { verified: number; unverified: number };
  statusDistributions?: {
    enquiries: Array<{ status: string; count: number }>;
    drawingRequests: Array<{ status: string; count: number }>;
  };
};
