export type EnquiryUserRef = {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

export type EnquiryStatusHistoryEntry = {
  previousStatus?: string | null;
  newStatus: string;
  changedBy?: EnquiryUserRef | string | null;
  changedAt?: string;
  remarks?: string;
};

export type EnquiryInternalNote = {
  content: string;
  createdBy?: EnquiryUserRef | string | null;
  createdAt?: string;
};

export type EnquiryRecord = {
  _id: string;
  id?: string;
  fullName: string;
  company?: string;
  email?: string;
  phone?: string;
  selectedProducts?: string[];
  requirement?: string;
  duplicateFingerprint?: string | null;
  status?: string;
  assignedTo?: EnquiryUserRef | string | null;
  followUpDate?: string | null;
  internalNotes?: EnquiryInternalNote[];
  statusHistory?: EnquiryStatusHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
};
