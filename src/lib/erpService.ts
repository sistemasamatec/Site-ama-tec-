import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { SERVICES_CATALOG, type ServicePageData } from '../data/services';
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_CATEGORIES,
  type EquipmentCategoryId,
  type EquipmentItem,
} from '../data/catalog';
import { extractYouTubeVideoId, safeExternalHref } from './mediaHelpers';
import type {
  AdminUserRecord,
  AuditLogRecord,
  BlogPostRecord,
  EquipmentItemRecord,
  JobPostingRecord,
  PortfolioItemRecord,
  PromotionFormat,
  PromotionImageFit,
  PromotionItemRecord,
  ServiceFaqItem,
  ServiceItemRecord,
  SiteSettingsRecord,
  SocialProofItemRecord,
  SocialProofPlatform,
  SocialProofType,
  VideoGalleryItemRecord,
} from '../types/erp';

function cleanStr(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export function subscribeAuditLogsAdmin(
  cb: (items: AuditLogRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as AuditLogRecord) }));
      cb(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
  );
}

export function subscribePublicPortfolio(
  cb: (items: PortfolioItemRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'portfolio_items'))
    : query(collection(db, 'portfolio_items'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as PortfolioItemRecord) })));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'portfolio_items')
  );
}

export function subscribePublicBlog(
  cb: (items: BlogPostRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'blog_posts'))
    : query(collection(db, 'blog_posts'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as BlogPostRecord) })));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'blog_posts')
  );
}

export async function savePortfolioItemAdmin(
  item: Omit<PortfolioItemRecord, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = item.id || `pf_${Date.now()}`;
  const path = `portfolio_items/${id}`;
  try {
    await setDoc(doc(db, 'portfolio_items', id), {
      equipmentName: cleanStr(item.equipmentName, 140),
      brand: cleanStr(item.brand, 80),
      serviceSlug: cleanStr(item.serviceSlug, 80),
      equipmentSlug: cleanStr(item.equipmentSlug, 80),
      problemIdentified: cleanStr(item.problemIdentified, 1000),
      interventionExecuted: cleanStr(item.interventionExecuted, 1500),
      resultSummary: cleanStr(item.resultSummary, 600),
      serviceDate: cleanStr(item.serviceDate, 32),
      beforeNote: cleanStr(item.beforeNote, 400),
      afterNote: cleanStr(item.afterNote, 400),
      imageUrl: cleanStr(item.imageUrl || '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg', 400),
      published: Boolean(item.published),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveBlogPostAdmin(
  post: Omit<BlogPostRecord, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = post.id || `post_${Date.now()}`;
  const path = `blog_posts/${id}`;
  try {
    await setDoc(doc(db, 'blog_posts', id), {
      slug: cleanStr(post.slug, 128).toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
      title: cleanStr(post.title, 180),
      category: post.category,
      excerpt: cleanStr(post.excerpt, 400),
      content: cleanStr(post.content, 10000),
      authorName: cleanStr(post.authorName, 100),
      imageUrl: cleanStr(post.imageUrl || '/src/assets/images/about_amatec_workshop_1796190589840.jpg', 400),
      published: Boolean(post.published),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updatePortfolioItemAdmin(
  itemId: string,
  patch: Partial<Omit<PortfolioItemRecord, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `portfolio_items/${itemId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.equipmentName !== undefined) payload.equipmentName = cleanStr(patch.equipmentName, 140);
    if (patch.brand !== undefined) payload.brand = cleanStr(patch.brand, 80);
    if (patch.serviceSlug !== undefined) payload.serviceSlug = cleanStr(patch.serviceSlug, 80);
    if (patch.equipmentSlug !== undefined) payload.equipmentSlug = cleanStr(patch.equipmentSlug, 80);
    if (patch.problemIdentified !== undefined) payload.problemIdentified = cleanStr(patch.problemIdentified, 1000);
    if (patch.interventionExecuted !== undefined) payload.interventionExecuted = cleanStr(patch.interventionExecuted, 1500);
    if (patch.resultSummary !== undefined) payload.resultSummary = cleanStr(patch.resultSummary, 600);
    if (patch.serviceDate !== undefined) payload.serviceDate = cleanStr(patch.serviceDate, 32);
    if (patch.beforeNote !== undefined) payload.beforeNote = cleanStr(patch.beforeNote, 400);
    if (patch.afterNote !== undefined) payload.afterNote = cleanStr(patch.afterNote, 400);
    if (patch.imageUrl !== undefined) payload.imageUrl = cleanStr(patch.imageUrl, 400);
    if (patch.published !== undefined) payload.published = Boolean(patch.published);
    await updateDoc(doc(db, 'portfolio_items', itemId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateBlogPostAdmin(
  postId: string,
  patch: Partial<Omit<BlogPostRecord, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `blog_posts/${postId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.slug !== undefined) {
      payload.slug = cleanStr(patch.slug, 128).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    }
    if (patch.title !== undefined) payload.title = cleanStr(patch.title, 180);
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.excerpt !== undefined) payload.excerpt = cleanStr(patch.excerpt, 400);
    if (patch.content !== undefined) payload.content = cleanStr(patch.content, 10000);
    if (patch.authorName !== undefined) payload.authorName = cleanStr(patch.authorName, 100);
    if (patch.imageUrl !== undefined) payload.imageUrl = cleanStr(patch.imageUrl, 400);
    if (patch.published !== undefined) payload.published = Boolean(patch.published);
    await updateDoc(doc(db, 'blog_posts', postId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveSiteSettingsAdmin(settings: SiteSettingsRecord): Promise<void> {
  const path = 'site_settings/general';
  try {
    await setDoc(doc(db, 'site_settings', 'general'), {
      businessHoursWeekdays: cleanStr(settings.businessHoursWeekdays, 100),
      businessHoursSaturday: cleanStr(settings.businessHoursSaturday, 100),
      businessHoursSunday: cleanStr(settings.businessHoursSunday, 100),
      whatsappNumber: cleanStr(settings.whatsappNumber, 40),
      phoneSecondary: cleanStr(settings.phoneSecondary, 40),
      email: cleanStr(settings.email, 120),
      address: cleanStr(settings.address, 200),
      announcementText: cleanStr(settings.announcementText, 300),
      heroBadge: cleanStr(settings.heroBadge, 120),
      heroTitle: cleanStr(settings.heroTitle, 200),
      heroSubtitle: cleanStr(settings.heroSubtitle, 350),
      ctaTitle: cleanStr(settings.ctaTitle, 200),
      ctaSubtitle: cleanStr(settings.ctaSubtitle, 300),
      heroImageUrl: cleanStr(settings.heroImageUrl, 400),
      aboutImageUrl: cleanStr(settings.aboutImageUrl, 400),
      catDomesticImageUrl: cleanStr(settings.catDomesticImageUrl, 400),
      catIndustrialImageUrl: cleanStr(settings.catIndustrialImageUrl, 400),
      catElectronicsImageUrl: cleanStr(settings.catElectronicsImageUrl, 400),
      equipmentImagesJson: cleanStr(settings.equipmentImagesJson, 16000),
      serviceBannersJson: cleanStr(settings.serviceBannersJson, 16000),
      logoUrl: cleanStr(settings.logoUrl, 400),
      logoFooterUrl: cleanStr(settings.logoFooterUrl, 400),
      youtubeUrl: cleanStr(settings.youtubeUrl, 300),
      facebookUrl: cleanStr(settings.facebookUrl, 300),
      instagramUrl: cleanStr(settings.instagramUrl, 300),
      tiktokUrl: cleanStr(settings.tiktokUrl, 300),
      linkedinUrl: cleanStr(settings.linkedinUrl, 300),
      googleMapsUrl: cleanStr(settings.googleMapsUrl, 600),
      googleMapsLabel: cleanStr(settings.googleMapsLabel, 160),
      ...(typeof settings.googleMapsLat === 'number' &&
      Number.isFinite(settings.googleMapsLat) &&
      settings.googleMapsLat >= -90 &&
      settings.googleMapsLat <= 90
        ? { googleMapsLat: settings.googleMapsLat }
        : {}),
      ...(typeof settings.googleMapsLng === 'number' &&
      Number.isFinite(settings.googleMapsLng) &&
      settings.googleMapsLng >= -180 &&
      settings.googleMapsLng <= 180
        ? { googleMapsLng: settings.googleMapsLng }
        : {}),
      ...(typeof settings.servicesManaged === 'boolean'
        ? { servicesManaged: settings.servicesManaged }
        : {}),
      ...(typeof settings.equipmentsManaged === 'boolean'
        ? { equipmentsManaged: settings.equipmentsManaged }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function togglePortfolioPublishAdmin(
  itemId: string,
  published: boolean
): Promise<void> {
  const path = `portfolio_items/${itemId}`;
  try {
    await updateDoc(doc(db, 'portfolio_items', itemId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePortfolioItemAdmin(itemId: string): Promise<void> {
  const path = `portfolio_items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'portfolio_items', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function toggleBlogPublishAdmin(
  postId: string,
  published: boolean
): Promise<void> {
  const path = `blog_posts/${postId}`;
  try {
    await updateDoc(doc(db, 'blog_posts', postId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteBlogPostAdmin(postId: string): Promise<void> {
  const path = `blog_posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'blog_posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeAdminsList(
  cb: (items: AdminUserRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'admins'));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as AdminUserRecord) })));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
  );
}

export async function saveAdminUser(admin: Omit<AdminUserRecord, 'id' | 'createdAt'>): Promise<void> {
  const uid = cleanStr(admin.uid, 128);
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: cleanStr(admin.email, 200),
      name: cleanStr(admin.name, 120),
      role: admin.role,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateAdminUser(
  uid: string,
  patch: Pick<AdminUserRecord, 'name' | 'email' | 'role'>
): Promise<void> {
  const cleanUid = cleanStr(uid, 128);
  const path = `admins/${cleanUid}`;
  try {
    await updateDoc(doc(db, 'admins', cleanUid), {
      email: cleanStr(patch.email, 200),
      name: cleanStr(patch.name, 120),
      role: patch.role,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribePublicVideoGallery(
  cb: (items: VideoGalleryItemRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'video_gallery'))
    : query(collection(db, 'video_gallery'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as VideoGalleryItemRecord),
      }));
      items.sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
      cb(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'video_gallery')
  );
}

export async function saveVideoGalleryItemAdmin(
  item: Omit<VideoGalleryItemRecord, 'createdAt' | 'updatedAt' | 'youtubeId'>
): Promise<void> {
  const youtubeId = extractYouTubeVideoId(item.youtubeUrl);
  if (!youtubeId) {
    throw new Error('Link do YouTube inválido. Utilize um endereço youtube.com ou youtu.be válido.');
  }
  const trimmedSocial = (item.socialPostUrl || '').trim();
  if (trimmedSocial && !safeExternalHref(trimmedSocial)) {
    throw new Error('Link da rede social inválido. Utilize um endereço HTTPS válido.');
  }
  const id = item.id || `vid_${Date.now()}`;
  const path = `video_gallery/${id}`;
  try {
    await setDoc(doc(db, 'video_gallery', id), {
      title: cleanStr(item.title, 160),
      youtubeUrl: cleanStr(item.youtubeUrl, 300),
      youtubeId,
      category: cleanStr(item.category, 80) || 'Reparações & Bancada',
      serviceSlug: cleanStr(item.serviceSlug, 80),
      equipmentSlug: cleanStr(item.equipmentSlug, 80),
      socialPlatform: item.socialPlatform || 'YouTube',
      socialPostUrl: cleanStr(trimmedSocial, 300),
      description: cleanStr(item.description, 600),
      publishedDate: cleanStr(item.publishedDate, 32) || new Date().toISOString().slice(0, 7),
      published: Boolean(item.published),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateVideoGalleryItemAdmin(
  videoId: string,
  patch: Partial<Omit<VideoGalleryItemRecord, 'id' | 'createdAt' | 'updatedAt' | 'youtubeId'>>
): Promise<void> {
  const path = `video_gallery/${videoId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.title !== undefined) payload.title = cleanStr(patch.title, 160);
    if (patch.youtubeUrl !== undefined) {
      const youtubeId = extractYouTubeVideoId(patch.youtubeUrl);
      if (!youtubeId) {
        throw new Error('Link do YouTube inválido.');
      }
      payload.youtubeUrl = cleanStr(patch.youtubeUrl, 300);
      payload.youtubeId = youtubeId;
    }
    if (patch.category !== undefined) payload.category = cleanStr(patch.category, 80);
    if (patch.serviceSlug !== undefined) payload.serviceSlug = cleanStr(patch.serviceSlug, 80);
    if (patch.equipmentSlug !== undefined) payload.equipmentSlug = cleanStr(patch.equipmentSlug, 80);
    if (patch.socialPlatform !== undefined) payload.socialPlatform = patch.socialPlatform;
    if (patch.socialPostUrl !== undefined) {
      const trimmedSocial = patch.socialPostUrl.trim();
      if (trimmedSocial && !safeExternalHref(trimmedSocial)) {
        throw new Error('Link da rede social inválido.');
      }
      payload.socialPostUrl = cleanStr(trimmedSocial, 300);
    }
    if (patch.description !== undefined) payload.description = cleanStr(patch.description, 600);
    if (patch.publishedDate !== undefined) payload.publishedDate = cleanStr(patch.publishedDate, 32);
    if (patch.published !== undefined) payload.published = Boolean(patch.published);
    await updateDoc(doc(db, 'video_gallery', videoId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleVideoPublishAdmin(
  videoId: string,
  published: boolean
): Promise<void> {
  const path = `video_gallery/${videoId}`;
  try {
    await updateDoc(doc(db, 'video_gallery', videoId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteVideoGalleryItemAdmin(videoId: string): Promise<void> {
  const path = `video_gallery/${videoId}`;
  try {
    await deleteDoc(doc(db, 'video_gallery', videoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function cleanStringList(items: string[] | undefined, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((x) => cleanStr(x, maxLen))
    .filter((x) => x.length > 0)
    .slice(0, maxItems);
}

export function subscribePublicJobPostings(
  cb: (items: JobPostingRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'job_postings'), limit(100))
    : query(collection(db, 'job_postings'), where('published', '==', true), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as JobPostingRecord),
      }));
      items.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
      cb(items);
    },
    (err) => {
      if (!includeDrafts) {
        console.warn('Aviso ao consultar job_postings:', err instanceof Error ? err.message : String(err));
        cb([]);
        return;
      }
      cb([]);
      try {
        handleFirestoreError(err, OperationType.LIST, 'job_postings');
      } catch {
        // Admin UI já exibe estado vazio sem bloquear a renderização
      }
    }
  );
}

export async function saveJobPostingAdmin(
  job: Omit<JobPostingRecord, 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = job.id || `job_${Date.now()}`;
  const path = `job_postings/${id}`;
  const cleanSlug = cleanStr(job.slug, 128)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  try {
    await setDoc(doc(db, 'job_postings', id), {
      slug: cleanSlug || `vaga-${Date.now()}`,
      code: cleanStr(job.code, 40) || `VAGA-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      title: cleanStr(job.title, 160),
      department: cleanStr(job.department, 100),
      opportunityType: job.opportunityType,
      workSchedule: job.workSchedule,
      location: cleanStr(job.location, 120) || 'Luanda (Golf II, Kilamba-Kiaxi)',
      educationLevel: cleanStr(job.educationLevel, 120),
      experienceLevel: cleanStr(job.experienceLevel, 120),
      description: cleanStr(job.description, 5000),
      responsibilities: cleanStringList(job.responsibilities, 30, 300),
      requirements: cleanStringList(job.requirements, 30, 300),
      technicalSkills: cleanStringList(job.technicalSkills, 30, 120),
      behavioralSkills: cleanStringList(job.behavioralSkills, 30, 120),
      requiredDocuments: cleanStringList(job.requiredDocuments, 20, 160),
      headcount: Math.max(1, Math.min(100, Math.round(Number(job.headcount) || 1))),
      remunerationNote: cleanStr(job.remunerationNote, 200),
      closingDate: cleanStr(job.closingDate, 32),
      publishedAt: cleanStr(job.publishedAt, 32) || new Date().toISOString().slice(0, 10),
      shareHashtags: cleanStr(job.shareHashtags, 300),
      ogImageUrl: cleanStr(job.ogImageUrl, 400),
      status: job.status || 'aberta',
      published: Boolean(job.published),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateJobPostingAdmin(
  jobId: string,
  patch: Partial<Omit<JobPostingRecord, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `job_postings/${jobId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.slug !== undefined) {
      payload.slug = cleanStr(patch.slug, 128)
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (patch.code !== undefined) payload.code = cleanStr(patch.code, 40);
    if (patch.title !== undefined) payload.title = cleanStr(patch.title, 160);
    if (patch.department !== undefined) payload.department = cleanStr(patch.department, 100);
    if (patch.opportunityType !== undefined) payload.opportunityType = patch.opportunityType;
    if (patch.workSchedule !== undefined) payload.workSchedule = patch.workSchedule;
    if (patch.location !== undefined) payload.location = cleanStr(patch.location, 120);
    if (patch.educationLevel !== undefined) payload.educationLevel = cleanStr(patch.educationLevel, 120);
    if (patch.experienceLevel !== undefined) payload.experienceLevel = cleanStr(patch.experienceLevel, 120);
    if (patch.description !== undefined) payload.description = cleanStr(patch.description, 5000);
    if (patch.responsibilities !== undefined) payload.responsibilities = cleanStringList(patch.responsibilities, 30, 300);
    if (patch.requirements !== undefined) payload.requirements = cleanStringList(patch.requirements, 30, 300);
    if (patch.technicalSkills !== undefined) payload.technicalSkills = cleanStringList(patch.technicalSkills, 30, 120);
    if (patch.behavioralSkills !== undefined) payload.behavioralSkills = cleanStringList(patch.behavioralSkills, 30, 120);
    if (patch.requiredDocuments !== undefined) payload.requiredDocuments = cleanStringList(patch.requiredDocuments, 20, 160);
    if (patch.headcount !== undefined) payload.headcount = Math.max(1, Math.min(100, Math.round(Number(patch.headcount) || 1)));
    if (patch.remunerationNote !== undefined) payload.remunerationNote = cleanStr(patch.remunerationNote, 200);
    if (patch.closingDate !== undefined) payload.closingDate = cleanStr(patch.closingDate, 32);
    if (patch.publishedAt !== undefined) payload.publishedAt = cleanStr(patch.publishedAt, 32);
    if (patch.shareHashtags !== undefined) payload.shareHashtags = cleanStr(patch.shareHashtags, 300);
    if (patch.ogImageUrl !== undefined) payload.ogImageUrl = cleanStr(patch.ogImageUrl, 400);
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.published !== undefined) payload.published = Boolean(patch.published);
    await updateDoc(doc(db, 'job_postings', jobId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleJobPostingPublishAdmin(
  jobId: string,
  published: boolean
): Promise<void> {
  const path = `job_postings/${jobId}`;
  try {
    await updateDoc(doc(db, 'job_postings', jobId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteJobPostingAdmin(jobId: string): Promise<void> {
  const path = `job_postings/${jobId}`;
  try {
    await deleteDoc(doc(db, 'job_postings', jobId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function recordJobAuditLogAdmin(
  actorUid: string,
  actorEmail: string | undefined,
  entityId: string,
  action: string,
  details: string
): Promise<void> {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      entityType: 'job',
      entityId: cleanStr(entityId, 128),
      action: cleanStr(action, 80),
      actorUid: cleanStr(actorUid, 128),
      actorEmail: cleanStr(actorEmail, 200),
      details: cleanStr(details, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
  }
}

// ============================================================
// SERVIÇOS — CRUD Completo (/services/{serviceId})
// ============================================================

export function normalizeServiceSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 128);
}

function cleanFaqList(faqs: ServiceFaqItem[] | undefined): ServiceFaqItem[] {
  if (!Array.isArray(faqs)) return [];
  return faqs
    .map((f) => ({
      question: cleanStr(f?.question, 240),
      answer: cleanStr(f?.answer, 800),
    }))
    .filter((f) => f.question.length > 0 && f.answer.length > 0)
    .slice(0, 20);
}

export function defaultServiceToRecord(svc: ServicePageData): ServiceItemRecord {
  return {
    id: svc.slug,
    slug: svc.slug,
    number: svc.number,
    title: svc.title,
    shortTitle: svc.shortTitle,
    intro: svc.intro,
    description: svc.description,
    defaultBannerImageUrl: svc.defaultBannerImageUrl,
    defaultVideoCategories: [...svc.defaultVideoCategories],
    matchKeywords: [...svc.matchKeywords],
    coveredEquipments: [...svc.coveredEquipments],
    relatedEquipmentSlugs: [...svc.relatedEquipmentSlugs],
    evaluatedProblems: [...svc.evaluatedProblems],
    processSteps: [...svc.processSteps],
    benefits: [...svc.benefits],
    faqs: svc.faqs.map((f) => ({ ...f })),
    seoTitle: svc.seoTitle,
    seoDescription: svc.seoDescription,
    published: true,
    isDefaultSource: true,
  };
}

function serializeServicePayload(
  svc: Omit<ServiceItemRecord, 'id' | 'isDefaultSource' | 'createdAt' | 'updatedAt'>,
  fallbackSlug: string
) {
  const slug = normalizeServiceSlug(svc.slug || svc.title) || fallbackSlug;
  return {
    slug,
    number: cleanStr(svc.number, 8) || '01',
    title: cleanStr(svc.title, 160),
    shortTitle: cleanStr(svc.shortTitle || svc.title, 80),
    intro: cleanStr(svc.intro, 400),
    description: cleanStr(svc.description, 4000),
    defaultBannerImageUrl: cleanStr(
      svc.defaultBannerImageUrl || '/src/assets/images/cat_home_appliances_1796190587702.jpg',
      400
    ),
    defaultVideoCategories: cleanStringList(svc.defaultVideoCategories, 15, 80),
    matchKeywords: cleanStringList(svc.matchKeywords, 30, 80),
    coveredEquipments: cleanStringList(svc.coveredEquipments, 30, 140),
    relatedEquipmentSlugs: cleanStringList(svc.relatedEquipmentSlugs, 30, 80),
    evaluatedProblems: cleanStringList(svc.evaluatedProblems, 30, 200),
    processSteps: cleanStringList(svc.processSteps, 20, 220),
    benefits: cleanStringList(svc.benefits, 20, 220),
    faqs: cleanFaqList(svc.faqs),
    seoTitle: cleanStr(svc.seoTitle || `${svc.title} | Ama Tec`, 180),
    seoDescription: cleanStr(svc.seoDescription || svc.intro, 320),
    published: Boolean(svc.published),
  };
}

function sortServicesByNumber(items: ServiceItemRecord[]): ServiceItemRecord[] {
  return [...items].sort((a, b) => {
    const na = Number.parseInt(a.number, 10);
    const nb = Number.parseInt(b.number, 10);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return (a.number || '').localeCompare(b.number || '') || a.title.localeCompare(b.title);
  });
}

export function subscribePublicServices(
  cb: (items: ServiceItemRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'services'), limit(100))
    : query(collection(db, 'services'), where('published', '==', true), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as ServiceItemRecord),
      }));
      cb(sortServicesByNumber(items));
    },
    (err) => {
      if (!includeDrafts) {
        cb([]);
        return;
      }
      cb([]);
      try {
        handleFirestoreError(err, OperationType.LIST, 'services');
      } catch {
        // Admin UI mostra o erro sem bloquear o ecrã
      }
    }
  );
}

async function markServicesManagedInSettings(): Promise<void> {
  try {
    await updateDoc(doc(db, 'site_settings', 'general'), {
      servicesManaged: true,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Se site_settings/general ainda não existir, ignora silenciosamente
  }
}

export async function seedDefaultServicesToFirestoreAdmin(
  excludeSlug?: string
): Promise<number> {
  const targets = SERVICES_CATALOG.filter((s) => s.slug !== excludeSlug);
  const batch = writeBatch(db);
  for (const svc of targets) {
    const payload = serializeServicePayload(defaultServiceToRecord(svc), svc.slug);
    batch.set(doc(db, 'services', payload.slug), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    await markServicesManagedInSettings();
    return targets.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'services');
  }
}

export async function saveServiceItemAdmin(
  item: Omit<ServiceItemRecord, 'createdAt' | 'updatedAt'>
): Promise<string> {
  const slug = normalizeServiceSlug(item.slug || item.title);
  if (!slug || slug.length < 2) {
    throw new Error('Defina um identificador (slug) válido com pelo menos 2 caracteres.');
  }
  const id = normalizeServiceSlug(item.id || slug) || `svc-${Date.now()}`;
  const path = `services/${id}`;
  const payload = serializeServicePayload({ ...item, slug }, slug);
  try {
    await setDoc(doc(db, 'services', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await markServicesManagedInSettings();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateServiceItemAdmin(
  serviceId: string,
  item: Omit<ServiceItemRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `services/${serviceId}`;
  const payload = serializeServicePayload(item, serviceId);
  try {
    await updateDoc(doc(db, 'services', serviceId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    await markServicesManagedInSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleServicePublishAdmin(
  serviceId: string,
  published: boolean
): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await updateDoc(doc(db, 'services', serviceId), {
      published,
      updatedAt: serverTimestamp(),
    });
    await markServicesManagedInSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteServiceItemAdmin(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
    await markServicesManagedInSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function recordServiceAuditLogAdmin(
  actorUid: string,
  actorEmail: string | undefined,
  entityId: string,
  action: string,
  details: string
): Promise<void> {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      entityType: 'service',
      entityId: cleanStr(entityId, 128),
      action: cleanStr(action, 80),
      actorUid: cleanStr(actorUid, 128),
      actorEmail: cleanStr(actorEmail, 200),
      details: cleanStr(details, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
  }
}

// ============================================================
// EQUIPAMENTOS (33+) — CRUD Completo (/equipments/{equipmentId})
// ============================================================

function getCategoryLabelById(catId: EquipmentCategoryId): string {
  return EQUIPMENT_CATEGORIES.find((c) => c.id === catId)?.label || 'Equipamentos Domésticos';
}

export function inferDefaultServiceSlugsForEquipment(
  eq: Pick<EquipmentItem, 'slug' | 'categoryId'>
): string[] {
  const explicit = SERVICES_CATALOG.filter((s) => s.relatedEquipmentSlugs.includes(eq.slug)).map(
    (s) => s.slug
  );
  if (explicit.length > 0) return explicit;
  if (eq.categoryId === 'domesticos') {
    return ['reparacao-electrodomesticos', 'manutencao-correctiva', 'instalacao-equipamentos'];
  }
  if (eq.categoryId === 'comerciais-industriais') {
    return ['assistencia-industrial', 'assistencia-comercial', 'manutencao-preventiva'];
  }
  return ['assistencia-eletronica', 'reparacao-placas', 'informatica-comercial'];
}

export function defaultEquipmentToRecord(eq: EquipmentItem): EquipmentItemRecord {
  return {
    id: eq.slug,
    slug: eq.slug,
    name: eq.name,
    categoryId: eq.categoryId,
    categoryLabel: eq.categoryLabel,
    shortDescription: eq.shortDescription,
    detailedDescription: eq.detailedDescription,
    imageUrl: eq.imageUrl,
    coveredTypes: [...eq.coveredTypes],
    commonProblems: [...eq.commonProblems],
    availableServices: [...eq.availableServices],
    serviceSlugs: inferDefaultServiceSlugsForEquipment(eq),
    seoTitle: eq.seoTitle,
    seoDescription: eq.seoDescription,
    published: true,
    isDefaultSource: true,
  };
}

function serializeEquipmentPayload(
  eq: Omit<EquipmentItemRecord, 'id' | 'isDefaultSource' | 'createdAt' | 'updatedAt'>,
  fallbackSlug: string
) {
  const slug = normalizeServiceSlug(eq.slug || eq.name) || fallbackSlug;
  const catId: EquipmentCategoryId =
    eq.categoryId === 'comerciais-industriais' || eq.categoryId === 'eletronica-informatica'
      ? eq.categoryId
      : 'domesticos';
  return {
    slug,
    name: cleanStr(eq.name, 140),
    categoryId: catId,
    categoryLabel: cleanStr(eq.categoryLabel || getCategoryLabelById(catId), 80),
    shortDescription: cleanStr(eq.shortDescription, 320),
    detailedDescription: cleanStr(eq.detailedDescription, 3000),
    imageUrl: cleanStr(
      eq.imageUrl || '/src/assets/images/cat_home_appliances_1796190587702.jpg',
      400
    ),
    coveredTypes: cleanStringList(eq.coveredTypes, 30, 140),
    commonProblems: cleanStringList(eq.commonProblems, 30, 200),
    availableServices: cleanStringList(eq.availableServices, 30, 160),
    serviceSlugs: cleanStringList(eq.serviceSlugs, 20, 80),
    seoTitle: cleanStr(eq.seoTitle || `Reparação de ${eq.name} em Luanda | Ama Tec`, 180),
    seoDescription: cleanStr(eq.seoDescription || eq.shortDescription, 320),
    published: Boolean(eq.published),
  };
}

function sortEquipments(items: EquipmentItemRecord[]): EquipmentItemRecord[] {
  const catOrder: Record<string, number> = {
    domesticos: 1,
    'comerciais-industriais': 2,
    'eletronica-informatica': 3,
  };
  return [...items].sort((a, b) => {
    const ca = catOrder[a.categoryId] || 9;
    const cb = catOrder[b.categoryId] || 9;
    if (ca !== cb) return ca - cb;
    return a.name.localeCompare(b.name, 'pt');
  });
}

export function subscribePublicEquipments(
  cb: (items: EquipmentItemRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'equipments'), limit(200))
    : query(collection(db, 'equipments'), where('published', '==', true), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as EquipmentItemRecord),
      }));
      cb(sortEquipments(items));
    },
    (err) => {
      if (!includeDrafts) {
        cb([]);
        return;
      }
      cb([]);
      try {
        handleFirestoreError(err, OperationType.LIST, 'equipments');
      } catch {
        // Admin UI mostra erro sem bloquear o ecrã
      }
    }
  );
}

async function markEquipmentsManagedInSettings(): Promise<void> {
  try {
    await updateDoc(doc(db, 'site_settings', 'general'), {
      equipmentsManaged: true,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Se site_settings/general ainda não existir, ignora silenciosamente
  }
}

export async function seedDefaultEquipmentsToFirestoreAdmin(
  excludeSlug?: string
): Promise<number> {
  const targets = EQUIPMENT_CATALOG.filter((e) => e.slug !== excludeSlug);
  const batch = writeBatch(db);
  for (const eq of targets) {
    const payload = serializeEquipmentPayload(defaultEquipmentToRecord(eq), eq.slug);
    batch.set(doc(db, 'equipments', payload.slug), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    await markEquipmentsManagedInSettings();
    return targets.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'equipments');
  }
}

export async function saveEquipmentItemAdmin(
  item: Omit<EquipmentItemRecord, 'createdAt' | 'updatedAt'>
): Promise<string> {
  const slug = normalizeServiceSlug(item.slug || item.name);
  if (!slug || slug.length < 2) {
    throw new Error('Defina um identificador (slug) válido com pelo menos 2 caracteres.');
  }
  const id = normalizeServiceSlug(item.id || slug) || `eq-${Date.now()}`;
  const path = `equipments/${id}`;
  const payload = serializeEquipmentPayload({ ...item, slug }, slug);
  try {
    await setDoc(doc(db, 'equipments', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await markEquipmentsManagedInSettings();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateEquipmentItemAdmin(
  equipmentId: string,
  item: Omit<EquipmentItemRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `equipments/${equipmentId}`;
  const payload = serializeEquipmentPayload(item, equipmentId);
  try {
    await updateDoc(doc(db, 'equipments', equipmentId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    await markEquipmentsManagedInSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleEquipmentPublishAdmin(
  equipmentId: string,
  published: boolean
): Promise<void> {
  const path = `equipments/${equipmentId}`;
  try {
    await updateDoc(doc(db, 'equipments', equipmentId), {
      published,
      updatedAt: serverTimestamp(),
    });
    await markEquipmentsManagedInSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteEquipmentItemAdmin(equipmentId: string): Promise<void> {
  const path = `equipments/${equipmentId}`;
  try {
    await deleteDoc(doc(db, 'equipments', equipmentId));
    await markEquipmentsManagedInSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function recordEquipmentAuditLogAdmin(
  actorUid: string,
  actorEmail: string | undefined,
  entityId: string,
  action: string,
  details: string
): Promise<void> {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      entityType: 'equipment',
      entityId: cleanStr(entityId, 128),
      action: cleanStr(action, 80),
      actorUid: cleanStr(actorUid, 128),
      actorEmail: cleanStr(actorEmail, 200),
      details: cleanStr(details, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
  }
}

// ============================================================
// PROVA SOCIAL — Links & Arquivos das Redes (/social_proof/{itemId})
// ============================================================

const VALID_SOCIAL_PROOF_PLATFORMS: SocialProofPlatform[] = [
  'Instagram',
  'Facebook',
  'TikTok',
  'YouTube',
  'LinkedIn',
  'WhatsApp',
  'Google',
];

const VALID_SOCIAL_PROOF_TYPES: SocialProofType[] = [
  'post',
  'reel',
  'review',
  'before_after',
];

export function subscribePublicSocialProof(
  cb: (items: SocialProofItemRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'social_proof'), limit(200))
    : query(collection(db, 'social_proof'), where('published', '==', true), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as SocialProofItemRecord),
      }));
      items.sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
      cb(items);
    },
    (err) => {
      if (!includeDrafts) {
        cb([]);
        return;
      }
      cb([]);
      try {
        handleFirestoreError(err, OperationType.LIST, 'social_proof');
      } catch {
        // Admin UI exibe erro sem bloquear o ecrã
      }
    }
  );
}

export async function saveSocialProofItemAdmin(
  item: Omit<SocialProofItemRecord, 'createdAt' | 'updatedAt'>
): Promise<string> {
  const trimmedUrl = (item.postUrl || '').trim();
  if (trimmedUrl && !safeExternalHref(trimmedUrl)) {
    throw new Error('Link da rede social inválido. Utilize um endereço HTTPS válido.');
  }
  const id = item.id || `sp_${Date.now()}`;
  const path = `social_proof/${id}`;
  const platform: SocialProofPlatform = VALID_SOCIAL_PROOF_PLATFORMS.includes(item.platform)
    ? item.platform
    : 'Instagram';
  const proofType: SocialProofType = VALID_SOCIAL_PROOF_TYPES.includes(item.proofType)
    ? item.proofType
    : 'post';
  try {
    await setDoc(doc(db, 'social_proof', id), {
      title: cleanStr(item.title, 160),
      platform,
      proofType,
      postUrl: cleanStr(trimmedUrl, 500),
      imageUrl: cleanStr(item.imageUrl, 400),
      excerpt: cleanStr(item.excerpt, 600),
      authorLabel: cleanStr(item.authorLabel, 80),
      publishedDate: cleanStr(item.publishedDate, 32) || new Date().toISOString().slice(0, 7),
      serviceSlug: cleanStr(item.serviceSlug, 80),
      equipmentSlug: cleanStr(item.equipmentSlug, 80),
      published: Boolean(item.published),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateSocialProofItemAdmin(
  itemId: string,
  patch: Partial<Omit<SocialProofItemRecord, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `social_proof/${itemId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.title !== undefined) payload.title = cleanStr(patch.title, 160);
    if (patch.platform !== undefined && VALID_SOCIAL_PROOF_PLATFORMS.includes(patch.platform)) {
      payload.platform = patch.platform;
    }
    if (patch.proofType !== undefined && VALID_SOCIAL_PROOF_TYPES.includes(patch.proofType)) {
      payload.proofType = patch.proofType;
    }
    if (patch.postUrl !== undefined) {
      const trimmedUrl = patch.postUrl.trim();
      if (trimmedUrl && !safeExternalHref(trimmedUrl)) {
        throw new Error('Link da rede social inválido. Utilize um endereço HTTPS válido.');
      }
      payload.postUrl = cleanStr(trimmedUrl, 500);
    }
    if (patch.imageUrl !== undefined) payload.imageUrl = cleanStr(patch.imageUrl, 400);
    if (patch.excerpt !== undefined) payload.excerpt = cleanStr(patch.excerpt, 600);
    if (patch.authorLabel !== undefined) payload.authorLabel = cleanStr(patch.authorLabel, 80);
    if (patch.publishedDate !== undefined) payload.publishedDate = cleanStr(patch.publishedDate, 32);
    if (patch.serviceSlug !== undefined) payload.serviceSlug = cleanStr(patch.serviceSlug, 80);
    if (patch.equipmentSlug !== undefined) payload.equipmentSlug = cleanStr(patch.equipmentSlug, 80);
    if (patch.published !== undefined) payload.published = Boolean(patch.published);
    await updateDoc(doc(db, 'social_proof', itemId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleSocialProofPublishAdmin(
  itemId: string,
  published: boolean
): Promise<void> {
  const path = `social_proof/${itemId}`;
  try {
    await updateDoc(doc(db, 'social_proof', itemId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSocialProofItemAdmin(itemId: string): Promise<void> {
  const path = `social_proof/${itemId}`;
  try {
    await deleteDoc(doc(db, 'social_proof', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function recordSocialProofAuditLogAdmin(
  actorUid: string,
  actorEmail: string | undefined,
  entityId: string,
  action: string,
  details: string
): Promise<void> {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      entityType: 'social_proof',
      entityId: cleanStr(entityId, 128),
      action: cleanStr(action, 80),
      actorUid: cleanStr(actorUid, 128),
      actorEmail: cleanStr(actorEmail, 200),
      details: cleanStr(details, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
  }
}

const VALID_PROMOTION_FORMATS: PromotionFormat[] = ['4:5', '1:1', '9:16', '16:9', '16:10'];
const VALID_PROMOTION_FITS: PromotionImageFit[] = ['contain', 'cover'];

function sanitizePromotionCtaUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '/agendamento';
  if (trimmed.startsWith('/')) return cleanStr(trimmed, 300);
  const safe = safeExternalHref(trimmed);
  return safe ? cleanStr(safe, 300) : '/agendamento';
}

export function subscribePublicPromotions(
  cb: (items: PromotionItemRecord[]) => void,
  includeDrafts = false
): Unsubscribe {
  const q = includeDrafts
    ? query(collection(db, 'promotions'), limit(40))
    : query(collection(db, 'promotions'), where('published', '==', true), limit(12));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as PromotionItemRecord) })));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'promotions')
  );
}

export async function savePromotionItemAdmin(
  item: Omit<PromotionItemRecord, 'createdAt' | 'updatedAt' | 'isDefaultSource'>
): Promise<string> {
  const rawId = (item.id || `promo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const id = rawId.slice(0, 128);
  const path = `promotions/${id}`;
  const format: PromotionFormat = VALID_PROMOTION_FORMATS.includes(item.format) ? item.format : '4:5';
  const imageFit: PromotionImageFit =
    item.imageFit && VALID_PROMOTION_FITS.includes(item.imageFit) ? item.imageFit : 'contain';
  try {
    await setDoc(doc(db, 'promotions', id), {
      title: cleanStr(item.title, 140),
      subtitle: cleanStr(item.subtitle, 360),
      badge: cleanStr(item.badge, 40),
      imageUrl: cleanStr(item.imageUrl, 400),
      imageFit,
      format,
      serviceCategoryId: cleanStr(item.serviceCategoryId, 80),
      ctaLabel: cleanStr(item.ctaLabel || 'Solicitar orçamento', 60),
      ctaUrl: sanitizePromotionCtaUrl(item.ctaUrl),
      whatsappText: cleanStr(item.whatsappText, 300),
      adCaption: cleanStr(item.adCaption, 1500),
      validUntil: cleanStr(item.validUntil, 32),
      published: Boolean(item.published),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

export async function updatePromotionItemAdmin(
  promoId: string,
  patch: Partial<Omit<PromotionItemRecord, 'id' | 'createdAt' | 'updatedAt' | 'isDefaultSource'>>
): Promise<void> {
  const path = `promotions/${promoId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.title !== undefined) payload.title = cleanStr(patch.title, 140);
    if (patch.subtitle !== undefined) payload.subtitle = cleanStr(patch.subtitle, 360);
    if (patch.badge !== undefined) payload.badge = cleanStr(patch.badge, 40);
    if (patch.imageUrl !== undefined) payload.imageUrl = cleanStr(patch.imageUrl, 400);
    if (patch.imageFit !== undefined && VALID_PROMOTION_FITS.includes(patch.imageFit)) {
      payload.imageFit = patch.imageFit;
    }
    if (patch.format !== undefined && VALID_PROMOTION_FORMATS.includes(patch.format)) {
      payload.format = patch.format;
    }
    if (patch.serviceCategoryId !== undefined) {
      payload.serviceCategoryId = cleanStr(patch.serviceCategoryId, 80);
    }
    if (patch.ctaLabel !== undefined) payload.ctaLabel = cleanStr(patch.ctaLabel, 60);
    if (patch.ctaUrl !== undefined) payload.ctaUrl = sanitizePromotionCtaUrl(patch.ctaUrl);
    if (patch.whatsappText !== undefined) payload.whatsappText = cleanStr(patch.whatsappText, 300);
    if (patch.adCaption !== undefined) payload.adCaption = cleanStr(patch.adCaption, 1500);
    if (patch.validUntil !== undefined) payload.validUntil = cleanStr(patch.validUntil, 32);
    if (patch.published !== undefined) payload.published = Boolean(patch.published);
    await updateDoc(doc(db, 'promotions', promoId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function togglePromotionPublishAdmin(
  promoId: string,
  published: boolean
): Promise<void> {
  const path = `promotions/${promoId}`;
  try {
    await updateDoc(doc(db, 'promotions', promoId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePromotionItemAdmin(promoId: string): Promise<void> {
  const path = `promotions/${promoId}`;
  try {
    await deleteDoc(doc(db, 'promotions', promoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function recordPromotionAuditLogAdmin(
  actorUid: string,
  actorEmail: string | undefined,
  entityId: string,
  action: string,
  details: string
): Promise<void> {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      entityType: 'promotion',
      entityId: cleanStr(entityId, 128),
      action: cleanStr(action, 80),
      actorUid: cleanStr(actorUid, 128),
      actorEmail: cleanStr(actorEmail, 200),
      details: cleanStr(details, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
  }
}
