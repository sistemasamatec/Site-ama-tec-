import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { extractYouTubeVideoId, isSafeImageUrl } from './mediaHelpers';
import type {
  AdminUserRecord,
  AuditLogRecord,
  BlogPostRecord,
  ClientProfile,
  ErpStatus,
  PendingServerIntake,
  PortfolioItemRecord,
  QuoteStatus,
  ServiceRequestRecord,
  SiteSettingsRecord,
  VideoGalleryItemRecord,
  WorkOrderRecord,
  WorkOrderStatus,
} from '../types/erp';

function cleanStr(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export async function upsertClientProfile(
  uid: string,
  payload: Omit<ClientProfile, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
  isNewHint?: boolean
): Promise<void> {
  const path = `clients/${uid}`;
  try {
    const ref = doc(db, 'clients', uid);
    let shouldCreate = Boolean(isNewHint);
    if (isNewHint === undefined) {
      const existingSnap = await getDoc(ref);
      shouldCreate = !existingSnap.exists();
    } else if (isNewHint) {
      const existingSnap = await getDoc(ref);
      shouldCreate = !existingSnap.exists();
    }

    if (shouldCreate) {
      await setDoc(ref, {
        uid,
        fullName: cleanStr(payload.fullName, 120),
        phone: cleanStr(payload.phone, 32),
        whatsapp: cleanStr(payload.whatsapp || payload.phone, 32),
        email: cleanStr(payload.email, 200),
        clientType: payload.clientType,
        companyName: cleanStr(payload.companyName, 150),
        province: cleanStr(payload.province || 'Luanda', 80),
        municipality: cleanStr(payload.municipality, 80),
        neighborhood: cleanStr(payload.neighborhood, 100),
        address: cleanStr(payload.address, 300),
        consentAccepted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: cleanStr(payload.fullName, 120),
        phone: cleanStr(payload.phone, 32),
        whatsapp: cleanStr(payload.whatsapp || payload.phone, 32),
        companyName: cleanStr(payload.companyName, 150),
        province: cleanStr(payload.province || 'Luanda', 80),
        municipality: cleanStr(payload.municipality, 80),
        neighborhood: cleanStr(payload.neighborhood, 100),
        address: cleanStr(payload.address, 300),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function submitRequestToFirestore(
  input: Omit<ServiceRequestRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const docId = input.idempotencyKey;
  const path = `service_requests/${docId}`;
  try {
    // Check existing by idempotencyKey to prevent duplication
    const q = query(
      collection(db, 'service_requests'),
      where('clientUid', '==', input.clientUid),
      where('idempotencyKey', '==', input.idempotencyKey)
    );
    const existingSnap = await getDocs(q);
    if (!existingSnap.empty) {
      const existingData = existingSnap.docs[0].data() as ServiceRequestRecord;
      return existingData.requestCode;
    }

    const batch = writeBatch(db);
    const reqRef = doc(db, 'service_requests', docId);
    batch.set(reqRef, {
      requestCode: cleanStr(input.requestCode, 40),
      idempotencyKey: cleanStr(input.idempotencyKey, 128),
      source: input.source,
      clientUid: input.clientUid,
      fullName: cleanStr(input.fullName, 120),
      phone: cleanStr(input.phone, 32),
      whatsapp: cleanStr(input.whatsapp || input.phone, 32),
      email: cleanStr(input.email, 200),
      clientType: input.clientType,
      companyName: cleanStr(input.companyName, 150),
      equipmentSlug: cleanStr(input.equipmentSlug, 100),
      equipmentName: cleanStr(input.equipmentName, 140),
      equipmentCategory: cleanStr(input.equipmentCategory, 100),
      brand: cleanStr(input.brand, 80),
      model: cleanStr(input.model, 80),
      serialNumber: cleanStr(input.serialNumber, 80),
      problemDescription: cleanStr(input.problemDescription, 2000),
      attachmentNames: (input.attachmentNames || []).slice(0, 5).map((n) => cleanStr(n, 120)),
      attachmentUrls: (input.attachmentUrls || [])
        .filter((u) => isSafeImageUrl(u))
        .slice(0, 5)
        .map((u) => cleanStr(u, 400)),
      serviceMode: input.serviceMode,
      province: cleanStr(input.province || 'Luanda', 80),
      municipality: cleanStr(input.municipality, 80),
      neighborhood: cleanStr(input.neighborhood, 100),
      address: cleanStr(input.address, 300),
      preferredDate: cleanStr(input.preferredDate, 32),
      preferredPeriod: input.preferredPeriod,
      notes: cleanStr(input.notes, 1000),
      status: 'Pendente de confirmação',
      consentAccepted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const auditId = `aud_${docId}`;
    const auditRef = doc(db, 'audit_logs', auditId);
    batch.set(auditRef, {
      entityType: 'service_request',
      entityId: docId,
      action: 'CREATE_REQUEST',
      actorUid: auth.currentUser?.uid || input.clientUid,
      actorEmail: auth.currentUser?.email || input.email,
      details: `Pedido ${input.requestCode} registado via ${input.source} para ${input.equipmentName}.`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return input.requestCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncPendingIntakeToFirestore(
  intake: PendingServerIntake,
  adminUid: string,
  adminEmail: string
): Promise<void> {
  const docId = intake.idempotencyKey || intake.id;
  const path = `service_requests/${docId}`;
  try {
    const reqRef = doc(db, 'service_requests', docId);
    // Já gravado (ex.: pelo próprio cliente com conta): não regravar.
    if ((await getDoc(reqRef)).exists()) return;
    const batch = writeBatch(db);
    batch.set(reqRef, {
      requestCode: cleanStr(intake.requestCode, 40),
      idempotencyKey: cleanStr(docId, 128),
      source: intake.source,
      clientUid: `web_${docId}`,
      fullName: cleanStr(intake.fullName, 120),
      phone: cleanStr(intake.phone, 32),
      whatsapp: cleanStr(intake.whatsapp || intake.phone, 32),
      email: cleanStr(intake.email, 200),
      clientType: intake.clientType,
      companyName: cleanStr(intake.companyName, 150),
      equipmentSlug: cleanStr(intake.equipmentSlug, 100),
      equipmentName: cleanStr(intake.equipmentName, 140),
      equipmentCategory: cleanStr(intake.equipmentCategory, 100),
      brand: cleanStr(intake.brand, 80),
      model: cleanStr(intake.model, 80),
      serialNumber: cleanStr(intake.serialNumber, 80),
      problemDescription: cleanStr(intake.problemDescription, 2000),
      attachmentNames: (intake.attachmentNames || []).slice(0, 5).map((n) => cleanStr(n, 120)),
      attachmentUrls: (intake.attachmentUrls || [])
        .filter((u) => isSafeImageUrl(u))
        .slice(0, 5)
        .map((u) => cleanStr(u, 400)),
      serviceMode: intake.serviceMode,
      province: cleanStr(intake.province || 'Luanda', 80),
      municipality: cleanStr(intake.municipality, 80),
      neighborhood: cleanStr(intake.neighborhood, 100),
      address: cleanStr(intake.address, 300),
      preferredDate: cleanStr(intake.preferredDate, 32),
      preferredPeriod: intake.preferredPeriod,
      notes: cleanStr(intake.notes, 1000),
      status: 'Pendente de confirmação',
      consentAccepted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const auditRef = doc(db, 'audit_logs', `sync_${docId}`);
    batch.set(auditRef, {
      entityType: 'service_request',
      entityId: docId,
      action: 'SYNC_SERVER_INTAKE',
      actorUid: adminUid,
      actorEmail: adminEmail,
      details: `Pedido ${intake.requestCode} (${intake.source}) sincronizado no ERP.`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeClientRequests(
  uid: string,
  cb: (items: ServiceRequestRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'service_requests'),
    where('clientUid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as ServiceRequestRecord) }));
      cb(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'service_requests')
  );
}

export function subscribeClientWorkOrders(
  uid: string,
  cb: (items: WorkOrderRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'work_orders'),
    where('clientUid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as WorkOrderRecord) }));
      cb(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'work_orders')
  );
}

export function subscribeAllRequestsAdmin(
  cb: (items: ServiceRequestRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'service_requests'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as ServiceRequestRecord) }));
      cb(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'service_requests')
  );
}

export function subscribeAllWorkOrdersAdmin(
  cb: (items: WorkOrderRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'work_orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as WorkOrderRecord) }));
      cb(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'work_orders')
  );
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

export async function updateServiceRequestAdmin(
  requestId: string,
  patch: {
    status?: ErpStatus;
    proposedDate?: string;
    assignedTechnician?: string;
    notes?: string;
  },
  actorUid: string,
  actorEmail: string,
  auditDetails: string
): Promise<void> {
  const path = `service_requests/${requestId}`;
  try {
    const batch = writeBatch(db);
    const ref = doc(db, 'service_requests', requestId);
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.status !== undefined) updatePayload.status = patch.status;
    if (patch.proposedDate !== undefined) updatePayload.proposedDate = cleanStr(patch.proposedDate, 32);
    if (patch.assignedTechnician !== undefined) updatePayload.assignedTechnician = cleanStr(patch.assignedTechnician, 120);
    if (patch.notes !== undefined) updatePayload.notes = cleanStr(patch.notes, 1000);
    batch.update(ref, updatePayload);

    const auditRef = doc(db, 'audit_logs', `upd_${requestId}_${Date.now()}`);
    batch.set(auditRef, {
      entityType: 'service_request',
      entityId: requestId,
      action: 'UPDATE_STATUS',
      actorUid,
      actorEmail,
      details: cleanStr(auditDetails, 1000),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function convertRequestToWorkOrder(
  req: ServiceRequestRecord,
  technician: string,
  actorUid: string,
  actorEmail: string
): Promise<string> {
  if (!req.id) throw new Error('ID do pedido ausente.');
  if (req.linkedWorkOrderCode) {
    return req.linkedWorkOrderCode;
  }

  const osNumber = `OS-${new Date().getFullYear()}-${req.requestCode.slice(-6)}`;
  const orderId = `os_${req.id}`;
  const path = `work_orders/${orderId}`;

  try {
    const batch = writeBatch(db);
    const osRef = doc(db, 'work_orders', orderId);
    batch.set(osRef, {
      osNumber,
      requestId: req.id,
      clientUid: req.clientUid,
      clientName: cleanStr(req.fullName, 120),
      equipmentName: cleanStr(req.equipmentName, 140),
      brand: cleanStr(req.brand, 80),
      model: cleanStr(req.model, 80),
      diagnosis: cleanStr(req.problemDescription, 2000),
      quoteAmountAoa: 0,
      quoteStatus: 'Pendente',
      status: technician ? 'Técnico atribuído' : 'Confirmado',
      assignedTechnician: cleanStr(technician, 120),
      documentNotes: 'Ordem de Serviço gerada a partir de pedido integrado.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const reqRef = doc(db, 'service_requests', req.id);
    batch.update(reqRef, {
      linkedWorkOrderCode: osNumber,
      assignedTechnician: cleanStr(technician, 120),
      status: technician ? 'Técnico atribuído' : 'Confirmado',
      updatedAt: serverTimestamp(),
    });

    const auditRef = doc(db, 'audit_logs', `os_${req.id}_${Date.now()}`);
    batch.set(auditRef, {
      entityType: 'work_order',
      entityId: orderId,
      action: 'CONVERT_TO_WORK_ORDER',
      actorUid,
      actorEmail,
      details: `Pedido ${req.requestCode} convertido na Ordem de Serviço ${osNumber}.`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return osNumber;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateWorkOrderAdmin(
  orderId: string,
  patch: {
    status?: WorkOrderStatus;
    diagnosis?: string;
    quoteAmountAoa?: number;
    quoteStatus?: QuoteStatus;
    assignedTechnician?: string;
    documentNotes?: string;
  },
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const path = `work_orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    const osRef = doc(db, 'work_orders', orderId);
    const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined) updatePayload.status = patch.status;
    if (patch.diagnosis !== undefined) updatePayload.diagnosis = cleanStr(patch.diagnosis, 2000);
    if (patch.quoteAmountAoa !== undefined) updatePayload.quoteAmountAoa = Number(patch.quoteAmountAoa) || 0;
    if (patch.quoteStatus !== undefined) updatePayload.quoteStatus = patch.quoteStatus;
    if (patch.assignedTechnician !== undefined) updatePayload.assignedTechnician = cleanStr(patch.assignedTechnician, 120);
    if (patch.documentNotes !== undefined) updatePayload.documentNotes = cleanStr(patch.documentNotes, 1000);

    batch.update(osRef, updatePayload);
    batch.set(doc(db, 'audit_logs', `osupd_${orderId}_${Date.now()}`), {
      entityType: 'work_order',
      entityId: orderId,
      action: 'UPDATE_WORK_ORDER',
      actorUid,
      actorEmail,
      details: `Ordem de Serviço actualizada (${patch.status || 'dados técnicos'}).`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function respondClientQuote(
  orderId: string,
  decision: 'Aprovado' | 'Recusado'
): Promise<void> {
  const path = `work_orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'work_orders', orderId), {
      quoteStatus: decision,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateClientRequestPortal(
  requestId: string,
  patch: {
    preferredDate: string;
    preferredPeriod: 'manha' | 'tarde' | 'flexivel';
    notes: string;
  }
): Promise<void> {
  const path = `service_requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'service_requests', requestId), {
      preferredDate: cleanStr(patch.preferredDate, 32),
      preferredPeriod: patch.preferredPeriod,
      notes: cleanStr(patch.notes, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelClientRequestPortal(
  requestId: string,
  reason: string
): Promise<void> {
  const path = `service_requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'service_requests', requestId), {
      status: 'Cancelado',
      notes: cleanStr(reason || 'Cancelado pelo cliente através do Portal do Cliente.', 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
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
      logoUrl: cleanStr(settings.logoUrl, 400),
      logoFooterUrl: cleanStr(settings.logoFooterUrl, 400),
      youtubeUrl: cleanStr(settings.youtubeUrl, 300),
      facebookUrl: cleanStr(settings.facebookUrl, 300),
      instagramUrl: cleanStr(settings.instagramUrl, 300),
      tiktokUrl: cleanStr(settings.tiktokUrl, 300),
      linkedinUrl: cleanStr(settings.linkedinUrl, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeAllClientsAdmin(
  cb: (items: ClientProfile[]) => void
): Unsubscribe {
  const q = query(collection(db, 'clients'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as ClientProfile) })));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'clients')
  );
}

export async function deleteServiceRequestAdmin(requestId: string): Promise<void> {
  const path = `service_requests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'service_requests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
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
  const id = item.id || `vid_${Date.now()}`;
  const path = `video_gallery/${id}`;
  try {
    await setDoc(doc(db, 'video_gallery', id), {
      title: cleanStr(item.title, 160),
      youtubeUrl: cleanStr(item.youtubeUrl, 300),
      youtubeId,
      category: cleanStr(item.category, 80) || 'Reparações & Bancada',
      socialPlatform: item.socialPlatform || 'YouTube',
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
    if (patch.socialPlatform !== undefined) payload.socialPlatform = patch.socialPlatform;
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
