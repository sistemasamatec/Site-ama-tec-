import crypto from 'crypto';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import type {
  CareerApplicationRecord,
  JobPostingRecord,
  PendingServerIntake,
} from '../src/types/erp.ts';

/**
 * Ponte site → Ama Tec 365 (ERP).
 * Grava cada pedido do site na colecção `bookings` e cada candidatura na área de RH
 * (`hr_candidates`, `hr_applications`, `hr_internships`, `hr_notifications`) do ERP.
 * O ERP é a fonte oficial dos dados: o site não mantém base de dados paralela pública.
 *
 * Variáveis (apenas no servidor / Secrets do host):
 *   ERP_FIREBASE_PROJECT_ID, ERP_FIREBASE_CLIENT_EMAIL,
 *   ERP_FIREBASE_PRIVATE_KEY_B64 (chave PEM em Base64) ou ERP_FIREBASE_PRIVATE_KEY,
 *   ERP_FIRESTORE_DATABASE_ID, ERP_BOOKINGS_COLLECTION (por defeito "bookings"),
 *   ERP_CANDIDATES_COLLECTION, ERP_APPLICATIONS_COLLECTION,
 *   ERP_INTERNSHIPS_COLLECTION, ERP_HR_NOTIFICATIONS_COLLECTION.
 */

const APP_NAME = 'amatec-erp-bridge';

function readPrivateKey(): string {
  const b64 = (process.env.ERP_FIREBASE_PRIVATE_KEY_B64 || '').trim();
  if (b64) return Buffer.from(b64, 'base64').toString('utf8').trim();
  return (process.env.ERP_FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
}

export function isErpConfigured(): boolean {
  return Boolean(
    (process.env.ERP_FIREBASE_PROJECT_ID || '').trim() &&
      (process.env.ERP_FIREBASE_CLIENT_EMAIL || '').trim() &&
      readPrivateKey().includes('BEGIN PRIVATE KEY')
  );
}

let cachedDb: Firestore | null = null;

function getErpDb(): Firestore {
  if (cachedDb) return cachedDb;
  const existing = getApps().find((a) => a.name === APP_NAME);
  const app: App =
    existing ||
    initializeApp(
      {
        credential: cert({
          projectId: process.env.ERP_FIREBASE_PROJECT_ID!.trim(),
          clientEmail: process.env.ERP_FIREBASE_CLIENT_EMAIL!.trim(),
          privateKey: readPrivateKey(),
        }),
      },
      APP_NAME
    );
  const dbId = (process.env.ERP_FIRESTORE_DATABASE_ID || '').trim();
  cachedDb = dbId && dbId !== '(default)' ? getFirestore(app, dbId) : getFirestore(app);
  return cachedDb;
}

/** ID determinístico: a mesma idempotencyKey nunca cria dois bookings. */
export function bookingDocId(idempotencyKey: string): string {
  return crypto.createHash('sha1').update(`amatec-site:${idempotencyKey}`).digest('hex').slice(0, 20);
}

/** ID determinístico do candidato no ERP por email normalizado (ou telefone). */
export function candidateDocId(emailOrPhone: string): string {
  return crypto
    .createHash('sha1')
    .update(`amatec-hr-cand:${emailOrPhone.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 20);
}

/** ID determinístico da candidatura no ERP pela idempotencyKey. */
export function applicationDocId(idempotencyKey: string): string {
  return crypto
    .createHash('sha1')
    .update(`amatec-hr-app:${idempotencyKey}`)
    .digest('hex')
    .slice(0, 20);
}

/**
 * ÚNICO ponto de mapeamento site → schema de `bookings` do ERP.
 * Se o schema do ERP usar outros nomes de campo, ajustar apenas aqui.
 * O pedido completo vai também em `site` para não perder nenhum dado.
 */
export function mapIntakeToBooking(r: PendingServerIntake): Record<string, unknown> {
  return {
    status: 'pendente',
    source: r.source === 'AI_AGENT' ? 'site-ia' : 'site',
    siteRequestCode: r.requestCode,
    idempotencyKey: r.idempotencyKey,
    clientName: r.fullName,
    clientPhone: r.phone,
    clientWhatsapp: r.whatsapp,
    clientEmail: r.email,
    clientType: r.clientType,
    companyName: r.companyName || '',
    service: r.equipmentName,
    equipmentCategory: r.equipmentCategory,
    brand: r.brand,
    model: r.model,
    serialNumber: r.serialNumber,
    description: r.problemDescription,
    serviceMode: r.serviceMode,
    address: [r.province, r.municipality, r.neighborhood, r.address].filter(Boolean).join(', '),
    date: r.preferredDate,
    period: r.preferredPeriod,
    notes: r.notes || '',
    attachmentUrls: r.attachmentUrls,
    consentAccepted: r.consentAccepted === true,
    site: r,
    createdAt: FieldValue.serverTimestamp(),
    createdAtIso: r.createdAtIso,
  };
}

export async function writeBookingToErp(
  r: PendingServerIntake
): Promise<{ id: string; created: boolean }> {
  const db = getErpDb();
  const collectionName = (process.env.ERP_BOOKINGS_COLLECTION || 'bookings').trim();
  const id = bookingDocId(r.idempotencyKey);
  try {
    await db.collection(collectionName).doc(id).create(mapIntakeToBooking(r));
    return { id, created: true };
  } catch (err) {
    const code = (err as { code?: number | string }).code;
    if (code === 6 || code === 'already-exists') return { id, created: false };
    throw err;
  }
}

export function mapApplicationToCandidate(app: CareerApplicationRecord): Record<string, unknown> {
  return {
    fullName: app.fullName,
    email: app.email.trim().toLowerCase(),
    phone: app.phone,
    whatsapp: app.whatsapp || app.phone,
    province: app.province,
    municipality: app.municipality,
    neighborhood: app.neighborhood || '',
    linkedinOrPortfolio: app.linkedinOrPortfolio || '',
    educationLevel: app.educationLevel,
    courseOrField: app.courseOrField,
    institution: app.institution,
    graduationStatus: app.graduationStatus,
    graduationYear: app.graduationYear || '',
    noPriorExperience: app.noPriorExperience,
    experiences: app.experiences,
    technicalSkills: app.technicalSkills,
    behavioralSkills: app.behavioralSkills,
    toolsAndSoftware: app.toolsAndSoftware || '',
    talentPoolOptIn: app.talentPoolConsentAccepted === true,
    talentPoolRetentionMonths: app.talentPoolConsentAccepted ? 24 : 0,
    lastApplicationCode: app.applicationCode,
    lastInterestArea: app.interestArea,
    source: 'site-carreiras',
    updatedAt: FieldValue.serverTimestamp(),
    updatedAtIso: app.updatedAtIso,
  };
}

export function mapApplicationToHrRecord(
  app: CareerApplicationRecord,
  signedDocUrls: { docId: string; kind: string; originalFilename: string; signedUrl: string }[]
): Record<string, unknown> {
  return {
    applicationCode: app.applicationCode,
    idempotencyKey: app.idempotencyKey,
    candidateId: candidateDocId(app.email || app.phone),
    applicationKind: app.applicationKind,
    jobId: app.jobId || '',
    jobSlug: app.jobSlug || '',
    jobCode: app.jobCode || '',
    jobTitle: app.jobTitle || '',
    interestArea: app.interestArea,
    channelSource: app.channelSource || 'WEBSITE',
    fullName: app.fullName,
    email: app.email.trim().toLowerCase(),
    phone: app.phone,
    whatsapp: app.whatsapp,
    availability: app.availability,
    motivationalSummary: app.motivationalSummary || '',
    documentLinks: signedDocUrls,
    applicationConsentAccepted: app.applicationConsentAccepted === true,
    talentPoolConsentAccepted: app.talentPoolConsentAccepted === true,
    status: app.status,
    nextStepNote: app.nextStepNote,
    origin: 'PORTAL_CARREIRAS',
    createdAt: FieldValue.serverTimestamp(),
    createdAtIso: app.createdAtIso,
  };
}

export function mapApplicationToInternshipRecord(
  app: CareerApplicationRecord,
  signedDocUrls: { docId: string; kind: string; originalFilename: string; signedUrl: string }[]
): Record<string, unknown> {
  return {
    applicationCode: app.applicationCode,
    internshipType:
      app.applicationKind === 'estagio-curricular' ? 'curricular' : 'profissional',
    candidateId: candidateDocId(app.email || app.phone),
    fullName: app.fullName,
    email: app.email.trim().toLowerCase(),
    phone: app.phone,
    institution: app.institution,
    courseOrField: app.courseOrField,
    educationLevel: app.educationLevel,
    graduationStatus: app.graduationStatus,
    interestArea: app.interestArea,
    availability: app.availability,
    documentLinks: signedDocUrls,
    status: app.status,
    origin: 'PORTAL_CARREIRAS',
    createdAt: FieldValue.serverTimestamp(),
    createdAtIso: app.createdAtIso,
  };
}

export async function writeCareerApplicationToErp(
  app: CareerApplicationRecord,
  signedDocUrls: { docId: string; kind: string; originalFilename: string; signedUrl: string }[]
): Promise<{
  candidateId: string;
  applicationId: string;
  internshipId?: string;
  created: boolean;
}> {
  const db = getErpDb();
  const candidatesCol = (process.env.ERP_CANDIDATES_COLLECTION || 'hr_candidates').trim();
  const appsCol = (process.env.ERP_APPLICATIONS_COLLECTION || 'hr_applications').trim();
  const internshipsCol = (process.env.ERP_INTERNSHIPS_COLLECTION || 'hr_internships').trim();
  const notificationsCol = (
    process.env.ERP_HR_NOTIFICATIONS_COLLECTION || 'hr_notifications'
  ).trim();

  const candId = candidateDocId(app.email || app.phone);
  const appId = applicationDocId(app.idempotencyKey);

  // Upsert perfil único do candidato (evita duplicação no ERP)
  await db.collection(candidatesCol).doc(candId).set(mapApplicationToCandidate(app), { merge: true });

  let created = true;
  try {
    await db
      .collection(appsCol)
      .doc(appId)
      .create(mapApplicationToHrRecord(app, signedDocUrls));
  } catch (err) {
    const code = (err as { code?: number | string }).code;
    if (code === 6 || code === 'already-exists') {
      created = false;
    } else {
      throw err;
    }
  }

  let internshipId: string | undefined;
  if (
    app.applicationKind === 'estagio-curricular' ||
    app.applicationKind === 'estagio-profissional'
  ) {
    internshipId = appId;
    try {
      await db
        .collection(internshipsCol)
        .doc(appId)
        .create(mapApplicationToInternshipRecord(app, signedDocUrls));
    } catch (err) {
      const code = (err as { code?: number | string }).code;
      if (code !== 6 && code !== 'already-exists') {
        throw err;
      }
    }
  }

  if (created) {
    await db
      .collection(notificationsCol)
      .doc(`notif_${appId}`)
      .set({
        type: 'NEW_CAREER_APPLICATION',
        applicationCode: app.applicationCode,
        candidateName: app.fullName,
        interestArea: app.interestArea,
        applicationKind: app.applicationKind,
        jobTitle: app.jobTitle || '',
        read: false,
        createdAt: FieldValue.serverTimestamp(),
        createdAtIso: app.createdAtIso,
      });
  }

  return {
    candidateId: candId,
    applicationId: appId,
    internshipId,
    created,
  };
}

export async function syncJobPostingToErp(job: JobPostingRecord): Promise<void> {
  if (!isErpConfigured() || !job.slug) return;
  const db = getErpDb();
  const jobsCol = (process.env.ERP_JOBS_COLLECTION || 'hr_jobs').trim();
  const docId = job.id || job.slug;
  await db
    .collection(jobsCol)
    .doc(docId)
    .set(
      {
        ...job,
        source: 'site-carreiras',
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
}

