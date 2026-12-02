export type ClientType = 'particular' | 'empresa';
export type ServiceMode = 'domicilio' | 'oficina' | 'empresa';
export type PreferredPeriod = 'manha' | 'tarde' | 'flexivel';
export type RequestSource = 'WEBSITE' | 'AI_AGENT';

export type ErpStatus =
  | 'Pendente de confirmação'
  | 'Confirmado'
  | 'Reagendamento solicitado'
  | 'Técnico atribuído'
  | 'Em atendimento'
  | 'Concluído'
  | 'Cancelado';

export type WorkOrderStatus =
  | 'Pendente de confirmação'
  | 'Confirmado'
  | 'Técnico atribuído'
  | 'Em atendimento'
  | 'Concluído'
  | 'Cancelado';

export type QuoteStatus = 'Pendente' | 'Disponibilizado' | 'Aprovado' | 'Recusado';

export interface ClientProfile {
  id?: string;
  uid: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email: string;
  clientType: ClientType;
  companyName?: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  address?: string;
  consentAccepted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceRequestRecord {
  id?: string;
  requestCode: string;
  idempotencyKey: string;
  source: RequestSource;
  clientUid: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email: string;
  clientType: ClientType;
  companyName?: string;
  equipmentSlug: string;
  equipmentName: string;
  equipmentCategory?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  problemDescription: string;
  attachmentNames?: string[];
  attachmentUrls?: string[];
  serviceMode: ServiceMode;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  address?: string;
  preferredDate: string;
  preferredPeriod: PreferredPeriod;
  notes?: string;
  status: ErpStatus;
  proposedDate?: string;
  assignedTechnician?: string;
  linkedWorkOrderCode?: string;
  consentAccepted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkOrderRecord {
  id?: string;
  osNumber: string;
  requestId: string;
  clientUid: string;
  clientName: string;
  equipmentName: string;
  brand?: string;
  model?: string;
  diagnosis?: string;
  quoteAmountAoa?: number;
  quoteStatus: QuoteStatus;
  status: WorkOrderStatus;
  assignedTechnician?: string;
  documentNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogRecord {
  id?: string;
  entityType: 'service_request' | 'work_order' | 'client' | 'portfolio' | 'blog' | 'settings';
  entityId: string;
  action: string;
  actorUid: string;
  actorEmail?: string;
  details: string;
  createdAt?: unknown;
}

export interface PortfolioItemRecord {
  id?: string;
  equipmentName: string;
  brand?: string;
  problemIdentified: string;
  interventionExecuted: string;
  resultSummary: string;
  serviceDate: string;
  beforeNote?: string;
  afterNote?: string;
  imageUrl?: string;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BlogCategory =
  | 'Dicas de manutenção'
  | 'Cuidados com electrodomésticos'
  | 'Problemas frequentes'
  | 'Tecnologia'
  | 'Informática'
  | 'Equipamentos industriais'
  | 'Segurança eléctrica'
  | 'Inovação'
  | 'Novidades Ama Tec';

export interface BlogPostRecord {
  id?: string;
  slug: string;
  title: string;
  category: BlogCategory;
  excerpt: string;
  content: string;
  authorName: string;
  imageUrl?: string;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUserRecord {
  id?: string;
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'technician' | 'staff';
  createdAt?: unknown;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  contact: string;
  subject: string;
  message: string;
  createdAtIso: string;
}

export type VideoSocialPlatform = 'YouTube' | 'Instagram' | 'TikTok' | 'Facebook' | 'LinkedIn';

export interface VideoGalleryItemRecord {
  id?: string;
  title: string;
  youtubeUrl: string;
  youtubeId: string;
  category: string;
  socialPlatform: VideoSocialPlatform;
  description?: string;
  publishedDate: string;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettingsRecord {
  businessHoursWeekdays: string;
  businessHoursSaturday: string;
  businessHoursSunday?: string;
  whatsappNumber: string;
  phoneSecondary: string;
  email: string;
  address?: string;
  announcementText?: string;
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  ctaTitle?: string;
  ctaSubtitle?: string;
  heroImageUrl?: string;
  aboutImageUrl?: string;
  catDomesticImageUrl?: string;
  catIndustrialImageUrl?: string;
  catElectronicsImageUrl?: string;
  equipmentImagesJson?: string;
  logoUrl?: string;
  logoFooterUrl?: string;
  youtubeUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  linkedinUrl?: string;
  updatedAt?: unknown;
}

export interface PendingServerIntake {
  id: string;
  requestCode: string;
  idempotencyKey: string;
  source: RequestSource;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email: string;
  clientType: ClientType;
  companyName?: string;
  equipmentSlug: string;
  equipmentName: string;
  equipmentCategory?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  problemDescription: string;
  attachmentNames?: string[];
  attachmentUrls?: string[];
  serviceMode: ServiceMode;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  address?: string;
  preferredDate: string;
  preferredPeriod: PreferredPeriod;
  notes?: string;
  status: ErpStatus;
  consentAccepted: boolean;
  createdAtIso: string;
}

export interface ServerMetricsSnapshot {
  totalPageViews: number;
  uniqueVisitors: number;
  whatsappClicks: number;
  bookingSubmits: number;
  aiSessions: number;
  topPages: Record<string, number>;
  topEquipments: Record<string, number>;
  recentSources: Record<string, number>;
  pendingIntakeCount: number;
}
