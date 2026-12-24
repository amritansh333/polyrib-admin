export type DrawingRequestFile = {
  fileId: string;
  originalFilename?: string;
  originalName?: string;
  storedFilename?: string;
  checksum?: string;
  storageProvider?: string;
  storageKey?: string;
  resourceType?: 'raw' | 'image';
  detectedMimeType?: string;
  mimeType?: string;
  extension?: string;
  fileSize?: number;
  size?: number;
  validationStatus?: string;
  scanStatus?: string;
  uploadedAt?: string;
  previewAvailable?: boolean;
  canDownload?: boolean;
};

export type DrawingRequestStatus =
  | 'New'
  | 'Under Review'
  | 'Technical Review'
  | 'Quotation Preparation'
  | 'Quotation Sent'
  | 'Completed'
  | 'Rejected';

export type DrawingRequest = {
  _id?: string;
  id?: string;
  fullName?: string;
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  notes?: string;
  duplicateFingerprint?: string;
  idempotencyKey?: string;
  files?: DrawingRequestFile[];
  status?: DrawingRequestStatus | string;
  assignedTo?:
    { _id?: string; id?: string; name?: string; email?: string; role?: string } | string | null;
  followUpDate?: string | null;
  internalNotes?: Array<{
    content?: string;
    createdBy?: { _id?: string; id?: string; name?: string; email?: string } | string;
    createdAt?: string;
  }>;
  statusHistory?: Array<{
    previousStatus?: string;
    newStatus?: string;
    changedBy?: { _id?: string; id?: string; name?: string; email?: string } | string;
    changedAt?: string;
    remarks?: string;
  }>;
  downloadHistory?: Array<{
    adminId?: { _id?: string; id?: string; name?: string; email?: string } | string;
    fileId?: string;
    downloadedAt?: string;
    ip?: string;
    userAgent?: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
};

export type DrawingRequestStats = {
  total: number;
  newRequests: number;
  inProgress: number;
  completed: number;
  closed: number;
  awaitingReview: number;
  awaitingFollowUp: number;
  overdueFollowUp: number;
};
