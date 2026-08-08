export type LeadStatus = 'NEW' | 'CONTACTED' | 'INTERESTED' | 'CONVERTED' | 'DEAD';

export interface LeadHistoryEntry {
  status: string;
  note: string;
  createdBy: string;
  creatorName: string;
  createdAt: string;
}

export interface Lead {
  leadId: number;
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
  courseId: number;
  courseName: string;
  timeToCall: string | null;
  status: LeadStatus;
  assignToId: number | null;
  assignToName: string | null;
  createdAt: string;
  updatedAt: string;
  histories: LeadHistoryEntry[];
}

export interface LeadQueryParams {
  page?: number;
  size?: number;
  search?: string;
  status?: LeadStatus;
  courseId?: number;
}
