export enum LeadStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  REPLIED = 'replied',
  ENGAGED = 'engaged',
  CONVERTED = 'converted',
  UNRESPONSIVE = 'unresponsive'
}

export interface Lead {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  status: LeadStatus;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLeadDTO {
  name: string;
  email?: string;
  phone?: string;
  metadata?: Record<string, unknown>;
}
