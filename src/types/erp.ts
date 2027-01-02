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

export interface AuditLogRecord {
  id?: string;
  entityType: 'portfolio' | 'blog' | 'settings' | 'video' | 'job' | 'service' | 'equipment' | 'social_proof' | 'promotion';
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
  serviceSlug?: string;
  equipmentSlug?: string;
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
  | 'Problemas e soluções'
  | 'Equipamentos domésticos'
  | 'Equipamentos comerciais'
  | 'Equipamentos industriais'
  | 'Electricidade e instalações'
  | 'Guias de utilização'
  | 'Manutenção preventiva'
  | 'Notícias e novidades tecnológicas'
  | 'Cuidados com electrodomésticos'
  | 'Problemas frequentes'
  | 'Segurança eléctrica'
  | 'Informática'
  | 'Tecnologia'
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
  serviceSlug?: string;
  equipmentSlug?: string;
  socialPlatform: VideoSocialPlatform;
  socialPostUrl?: string;
  description?: string;
  publishedDate: string;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SocialProofPlatform =
  | 'Instagram'
  | 'Facebook'
  | 'TikTok'
  | 'YouTube'
  | 'LinkedIn'
  | 'WhatsApp'
  | 'Google';

export type SocialProofType = 'post' | 'reel' | 'review' | 'before_after';

export interface SocialProofItemRecord {
  id?: string;
  title: string;
  platform: SocialProofPlatform;
  proofType: SocialProofType;
  postUrl?: string;
  imageUrl?: string;
  excerpt?: string;
  authorLabel?: string;
  publishedDate: string;
  serviceSlug?: string;
  equipmentSlug?: string;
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
  serviceBannersJson?: string;
  logoUrl?: string;
  logoFooterUrl?: string;
  youtubeUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  linkedinUrl?: string;
  googleMapsUrl?: string;
  googleMapsLabel?: string;
  googleMapsLat?: number;
  googleMapsLng?: number;
  servicesManaged?: boolean;
  equipmentsManaged?: boolean;
  updatedAt?: unknown;
}

export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceItemRecord {
  id?: string;
  slug: string;
  number: string;
  title: string;
  shortTitle: string;
  intro: string;
  description: string;
  defaultBannerImageUrl: string;
  defaultVideoCategories: string[];
  matchKeywords: string[];
  coveredEquipments: string[];
  relatedEquipmentSlugs: string[];
  evaluatedProblems: string[];
  processSteps: string[];
  benefits: string[];
  faqs: ServiceFaqItem[];
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  isDefaultSource?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EquipmentCategoryIdType =
  | 'domesticos'
  | 'comerciais-industriais'
  | 'eletronica-informatica';

export interface EquipmentItemRecord {
  id?: string;
  slug: string;
  name: string;
  categoryId: EquipmentCategoryIdType;
  categoryLabel: string;
  shortDescription: string;
  detailedDescription: string;
  imageUrl: string;
  coveredTypes: string[];
  commonProblems: string[];
  availableServices: string[];
  serviceSlugs?: string[];
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  isDefaultSource?: boolean;
  createdAt?: unknown;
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

export interface PublicMetricsSnapshot {
  totalPageViews: number;
  uniqueVisitors: number;
  whatsappClicks: number;
  bookingSubmits: number;
}

export type CareerOpportunityType =
  | 'emprego'
  | 'estagio-curricular'
  | 'estagio-profissional'
  | 'candidatura-espontanea';

export type CareerWorkSchedule =
  | 'tempo-integral'
  | 'tempo-parcial'
  | 'flexivel'
  | 'estagio';

export type CareerJobStatus = 'rascunho' | 'aberta' | 'pausada' | 'encerrada';

export type CandidateApplicationStatus =
  | 'Candidatura recebida'
  | 'Em triagem'
  | 'Avaliação técnica'
  | 'Entrevista agendada'
  | 'Selecionado'
  | 'Banco de talentos'
  | 'Não selecionado';

export interface JobPostingRecord {
  id?: string;
  slug: string;
  code: string;
  title: string;
  department: string;
  opportunityType: CareerOpportunityType;
  workSchedule: CareerWorkSchedule;
  location: string;
  educationLevel: string;
  experienceLevel: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  technicalSkills?: string[];
  behavioralSkills?: string[];
  requiredDocuments?: string[];
  headcount: number;
  remunerationNote?: string;
  closingDate: string;
  publishedAt?: string;
  shareHashtags?: string;
  ogImageUrl?: string;
  status: CareerJobStatus;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CareerExperienceEntry {
  company: string;
  role: string;
  period: string;
  activities: string;
}

export interface CareerDocumentAttachment {
  docId: string;
  kind: 'cv' | 'certificado' | 'carta' | 'declaracao' | 'outro';
  originalFilename: string;
  mimeType: string;
  size: number;
  uploadedAtIso: string;
}

export interface CareerApplicationRecord {
  id: string;
  applicationCode: string;
  idempotencyKey: string;
  applicationKind: CareerOpportunityType;
  jobId?: string;
  jobSlug?: string;
  jobCode?: string;
  jobTitle?: string;
  interestArea: string;
  channelSource: string;
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  province: string;
  municipality: string;
  neighborhood?: string;
  linkedinOrPortfolio?: string;
  educationLevel: string;
  courseOrField: string;
  institution: string;
  graduationStatus: 'concluido' | 'a-frequentar' | 'interrompido';
  graduationYear?: string;
  noPriorExperience: boolean;
  experiences: CareerExperienceEntry[];
  technicalSkills: string[];
  behavioralSkills: string[];
  toolsAndSoftware?: string;
  availability: string;
  motivationalSummary?: string;
  documents: CareerDocumentAttachment[];
  applicationConsentAccepted: boolean;
  talentPoolConsentAccepted: boolean;
  status: CandidateApplicationStatus;
  nextStepNote: string;
  candidateMessages: {
    id: string;
    message: string;
    createdAtIso: string;
    authorLabel: string;
  }[];
  createdAtIso: string;
  updatedAtIso: string;
  syncedToErp?: boolean;
  erpCandidateId?: string;
  erpApplicationId?: string;
  erpInternshipId?: string;
  erpAttempts?: number;
  erpLastError?: string;
}

export interface PublicCandidateStatusView {
  applicationCode: string;
  applicationKind: CareerOpportunityType;
  jobTitle: string;
  interestArea: string;
  submittedAtIso: string;
  updatedAtIso: string;
  status: CandidateApplicationStatus;
  nextStepNote: string;
  candidateMessages: {
    id: string;
    message: string;
    createdAtIso: string;
    authorLabel: string;
  }[];
}

export type PromotionFormat = '4:5' | '1:1' | '9:16' | '16:9' | '16:10';
export type PromotionImageFit = 'contain' | 'cover';

export interface PromotionItemRecord {
  id?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  imageUrl: string;
  imageFit?: PromotionImageFit;
  format: PromotionFormat;
  serviceCategoryId?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  whatsappText?: string;
  adCaption?: string;
  validUntil?: string;
  published: boolean;
  isDefaultSource?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
