import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, type FunctionDeclaration, type Content } from '@google/genai';
import { EQUIPMENT_CATALOG } from './src/data/catalog.ts';
import { SERVICES_CATALOG } from './src/data/services.ts';
import { UNIFIED_SERVICE_CATEGORIES, resolveLegacyServiceRedirectUrl } from './src/data/serviceCategories.ts';
import { FAQ_ENTRIES } from './src/data/faq.ts';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  isErpConfigured,
  syncJobPostingToErp,
  writeBookingToErp,
  writeCareerApplicationToErp,
} from './server/erpBridge.ts';
import { injectPageMeta, resolvePageMeta } from './server/seoMeta.ts';
import {
  buildSignedDocumentUrl,
  detectCareerDocumentSignature,
  findDuplicateCareerApplication,
  generateApplicationCode,
  generateCandidateOtp,
  hashCandidateOtp,
  maskEmailForDisplay,
  maskPhoneForDisplay,
  normalizePhoneDigits,
  sanitizeCandidateStatusView,
  verifyCandidateOtp,
  verifySignedDocumentToken,
} from './server/careersCrypto.ts';
import { deleteImage, isCloudinaryConfigured, listImages, uploadImage } from './server/cloudinary.ts';
import { CANDIDATE_STATUS_ORDER, CAREERS_BRAND, isJobPubliclyActive } from './src/data/careers.ts';
import { parseGoogleMapsUrl, safeGoogleMapsHref } from './src/lib/mediaHelpers.ts';
import type {
  CandidateApplicationStatus,
  CareerApplicationRecord,
  CareerDocumentAttachment,
  CareerExperienceEntry,
  CareerOpportunityType,
  JobPostingRecord,
  PendingServerIntake,
  RequestSource,
  ServerMetricsSnapshot,
} from './src/types/erp.ts';

const PORT = Number(process.env.PORT) || 3000;
// DATA_DIR deve apontar para um volume persistente em produção (ex.: /data).
// Sem isto, métricas, mensagens de contacto e imagens enviadas perdem-se a cada redeploy.
const DATA_DIR = path.resolve(process.env.DATA_DIR || process.cwd());
const DATA_FILE = path.join(DATA_DIR, '.erp_runtime_store.json');
const UPLOADS_DIR = path.join(DATA_DIR, '.erp_uploads');
const CAREERS_PRIVATE_DOCS_DIR = path.join(DATA_DIR, '.careers_private_docs');
const BUILTIN_IMAGES_DIR = path.resolve(process.cwd(), 'src/assets/images');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(CAREERS_PRIVATE_DOCS_DIR)) {
  fs.mkdirSync(CAREERS_PRIVATE_DOCS_DIR, { recursive: true });
}

interface EncryptedBlob {
  iv: string;
  tag: string;
  ciphertext: string;
}

interface PersistedRuntimeStore extends Partial<RuntimeStore> {
  encryptedSensitiveData?: EncryptedBlob;
}

/** `syncedToFirestore` = já gravado em `bookings` do ERP. */
type QueuedIntake = PendingServerIntake & {
  syncedToFirestore?: boolean;
  erpBookingId?: string;
  erpAttempts?: number;
  erpLastError?: string;
};

interface StoredCareerDocumentMeta {
  docId: string;
  filenameOnDisk: string;
  originalFilename: string;
  kind: 'cv' | 'certificado' | 'carta' | 'declaracao' | 'outro';
  mimeType: string;
  size: number;
  uploadedAtIso: string;
}

interface StoredCareerOtpChallenge {
  salt: string;
  hash: string;
  expiresAt: number;
  attempts: number;
}

interface RuntimeStore {
  intakeQueue: QueuedIntake[];
  contactMessages: {
    id: string;
    name: string;
    contact: string;
    subject: string;
    message: string;
    createdAtIso: string;
  }[];
  careerApplications: CareerApplicationRecord[];
  careerDocuments: Record<string, StoredCareerDocumentMeta>;
  careerOtpChallenges: Record<string, StoredCareerOtpChallenge>;
  publishedBlogSlugs: string[];
  publishedJobsSeo: JobPostingRecord[];
  metrics: {
    totalPageViews: number;
    visitorHashes: string[];
    whatsappClicks: number;
    bookingSubmits: number;
    aiSessions: number;
    topPages: Record<string, number>;
    topEquipments: Record<string, number>;
    recentSources: Record<string, number>;
  };
}

function getEncryptionKey(): Buffer | null {
  const secret = (process.env.DATA_ENCRYPTION_KEY || '').trim();
  if (!secret) return null;
  return crypto.createHash('sha256').update(`amatec-aes256:${secret}`).digest();
}

function encryptSensitiveJson(payload: unknown, key: Buffer): EncryptedBlob {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    ciphertext: encrypted.toString('base64'),
  };
}

function decryptSensitiveJson<T>(blob: EncryptedBlob, key: Buffer): T | null {
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(blob.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(blob.tag, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(blob.ciphertext, 'base64')),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString('utf8')) as T;
  } catch {
    return null;
  }
}

function loadStore(): RuntimeStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedRuntimeStore;
      let intakeQueue = Array.isArray(parsed.intakeQueue) ? parsed.intakeQueue : [];
      let contactMessages = Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [];
      let careerApplications = Array.isArray(parsed.careerApplications)
        ? parsed.careerApplications
        : [];
      let careerDocuments =
        parsed.careerDocuments && typeof parsed.careerDocuments === 'object'
          ? parsed.careerDocuments
          : {};
      let careerOtpChallenges =
        parsed.careerOtpChallenges && typeof parsed.careerOtpChallenges === 'object'
          ? parsed.careerOtpChallenges
          : {};

      const encKey = getEncryptionKey();
      if (parsed.encryptedSensitiveData && encKey) {
        const decrypted = decryptSensitiveJson<{
          intakeQueue?: RuntimeStore['intakeQueue'];
          contactMessages?: RuntimeStore['contactMessages'];
          careerApplications?: RuntimeStore['careerApplications'];
          careerDocuments?: RuntimeStore['careerDocuments'];
          careerOtpChallenges?: RuntimeStore['careerOtpChallenges'];
        }>(parsed.encryptedSensitiveData, encKey);
        if (decrypted) {
          if (Array.isArray(decrypted.intakeQueue)) intakeQueue = decrypted.intakeQueue;
          if (Array.isArray(decrypted.contactMessages)) contactMessages = decrypted.contactMessages;
          if (Array.isArray(decrypted.careerApplications)) {
            careerApplications = decrypted.careerApplications;
          }
          if (decrypted.careerDocuments && typeof decrypted.careerDocuments === 'object') {
            careerDocuments = decrypted.careerDocuments;
          }
          if (decrypted.careerOtpChallenges && typeof decrypted.careerOtpChallenges === 'object') {
            careerOtpChallenges = decrypted.careerOtpChallenges;
          }
        }
      }

      return {
        intakeQueue,
        contactMessages,
        careerApplications,
        careerDocuments,
        careerOtpChallenges,
        publishedBlogSlugs: Array.isArray(parsed.publishedBlogSlugs) ? parsed.publishedBlogSlugs : [],
        publishedJobsSeo: Array.isArray(parsed.publishedJobsSeo) ? parsed.publishedJobsSeo : [],
        metrics: {
          totalPageViews: parsed.metrics?.totalPageViews || 0,
          visitorHashes: Array.isArray(parsed.metrics?.visitorHashes) ? parsed.metrics.visitorHashes : [],
          whatsappClicks: parsed.metrics?.whatsappClicks || 0,
          bookingSubmits: parsed.metrics?.bookingSubmits || 0,
          aiSessions: parsed.metrics?.aiSessions || 0,
          topPages: parsed.metrics?.topPages || {},
          topEquipments: parsed.metrics?.topEquipments || {},
          recentSources: parsed.metrics?.recentSources || {},
        },
      };
    }
  } catch {
    console.warn('Falha ao ler store local.');
  }
  return {
    intakeQueue: [],
    contactMessages: [],
    careerApplications: [],
    careerDocuments: {},
    careerOtpChallenges: {},
    publishedBlogSlugs: [],
    publishedJobsSeo: [],
    metrics: {
      totalPageViews: 0,
      visitorHashes: [],
      whatsappClicks: 0,
      bookingSubmits: 0,
      aiSessions: 0,
      topPages: {},
      topEquipments: {},
      recentSources: {},
    },
  };
}

function saveStore(currentStore: RuntimeStore): void {
  try {
    const encKey = getEncryptionKey();
    const toPersist: PersistedRuntimeStore = encKey
      ? {
          encryptedSensitiveData: encryptSensitiveJson(
            {
              intakeQueue: currentStore.intakeQueue,
              contactMessages: currentStore.contactMessages,
              careerApplications: currentStore.careerApplications,
              careerDocuments: currentStore.careerDocuments,
              careerOtpChallenges: currentStore.careerOtpChallenges,
            },
            encKey
          ),
          publishedBlogSlugs: currentStore.publishedBlogSlugs,
          publishedJobsSeo: currentStore.publishedJobsSeo,
          metrics: currentStore.metrics,
        }
      : currentStore;
    fs.writeFileSync(DATA_FILE, JSON.stringify(toPersist, null, 2), { encoding: 'utf-8', mode: 0o600 });
  } catch {
    console.warn('Falha ao gravar store local.');
  }
}

const store = loadStore();

// Memory-bounded sliding-window rate limiter per IP
const rateMap: Record<string, { count: number; resetAt: number }> = {};
function checkRateLimit(ip: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const keys = Object.keys(rateMap);
  if (keys.length > 200) {
    for (const k of keys) {
      if (rateMap[k].resetAt < now) delete rateMap[k];
    }
  }
  const entry = rateMap[ip];
  if (!entry || entry.resetAt < now) {
    rateMap[ip] = { count: 1, resetAt: now + windowMs };
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Auth/lookup brute-force lockout per IP + bucket
const authFailureMap: Record<string, { failures: number; lockedUntil: number; windowEndsAt: number }> = {};
function isAuthLockedOut(key: string): number {
  const now = Date.now();
  const keys = Object.keys(authFailureMap);
  if (keys.length > 300) {
    for (const k of keys) {
      if (authFailureMap[k].lockedUntil < now && authFailureMap[k].windowEndsAt < now) {
        delete authFailureMap[k];
      }
    }
  }
  const entry = authFailureMap[key];
  if (!entry) return 0;
  if (entry.lockedUntil > now) {
    return Math.ceil((entry.lockedUntil - now) / 1000);
  }
  return 0;
}

function recordAuthFailure(key: string, maxFailures = 5, lockDurationMs = 5 * 60_000): void {
  const now = Date.now();
  const entry = authFailureMap[key];
  if (!entry || entry.windowEndsAt < now) {
    authFailureMap[key] = {
      failures: 1,
      lockedUntil: 0,
      windowEndsAt: now + 10 * 60_000,
    };
    return;
  }
  entry.failures += 1;
  if (entry.failures >= maxFailures) {
    const multiplier = entry.failures >= maxFailures * 2 ? 2 : 1;
    entry.lockedUntil = now + lockDurationMs * multiplier;
  }
}

function clearAuthFailures(key: string): void {
  delete authFailureMap[key];
}

function digitsOnly(val: string): string {
  return val.replace(/\D/g, '');
}

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function dispatchErpWebhook(event: string, payload: unknown): void {
  const webhookUrl = (process.env.ERP_WEBHOOK_URL || '').trim();
  if (!webhookUrl || !isSafeExternalHttpsUrl(webhookUrl)) return;

  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    payload,
  });
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'amatec-erp-gateway/1.0',
  };
  const secret = (process.env.ERP_WEBHOOK_SECRET || '').trim();
  if (secret) {
    headers['X-Amatec-Signature'] = crypto.createHmac('sha256', secret).update(body).digest('hex');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  void fetch(webhookUrl, {
    method: 'POST',
    headers,
    body,
    signal: controller.signal,
  })
    .catch((err) => console.warn('Webhook ERP externo falhou:', err))
    .finally(() => clearTimeout(timer));
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const FIREBASE_UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
// Modelo do assistente IA: configurável sem alterar o código.
const GEMINI_MODEL = (process.env.GEMINI_MODEL || '').trim() || 'gemini-4-hydrogen';

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function detectImageSignature(buf: Buffer): 'jpg' | 'png' | 'webp' | 'gif' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'gif';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function setNoStoreHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
}

async function lookupFirebaseUser(
  req: Request,
  res: Response,
  failureBucket: string
): Promise<{ localId: string; email?: string; emailVerified: boolean; idToken: string } | null> {
  setNoStoreHeaders(res);
  const ip = req.ip || 'unknown';
  const rateKey = `${failureBucket}:${ip}`;
  const retryAfterSec = isAuthLockedOut(rateKey);
  if (retryAfterSec > 0) {
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({ error: 'Demasiadas tentativas inválidas. Aguarde antes de tentar novamente.' });
    return null;
  }

  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken || idToken.length > 4096) {
    recordAuthFailure(rateKey);
    res.status(401).json({ error: 'Autenticação necessária.' });
    return null;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      recordAuthFailure(rateKey);
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return null;
    }
    const lookupData = (await lookupRes.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const fbUser = lookupData.users?.[0];
    if (!fbUser || !fbUser.localId || !FIREBASE_UID_REGEX.test(fbUser.localId) || !fbUser.emailVerified) {
      recordAuthFailure(rateKey);
      res.status(403).json({ error: 'Conta não verificada.' });
      return null;
    }

    clearAuthFailures(rateKey);
    return {
      localId: fbUser.localId,
      email: fbUser.email,
      emailVerified: Boolean(fbUser.emailVerified),
      idToken,
    };
  } catch {
    res.status(500).json({ error: 'Falha ao validar credenciais.' });
    return null;
  }
}

async function verifyAdminBearer(req: Request, res: Response): Promise<boolean> {
  const ip = req.ip || 'unknown';
  const adminKey = `auth-admin:${ip}`;
  const retryAfterSec = isAuthLockedOut(adminKey);
  if (retryAfterSec > 0) {
    setNoStoreHeaders(res);
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({ error: 'Demasiadas tentativas administrativas falhadas. Aguarde antes de tentar novamente.' });
    return false;
  }

  const fbUser = await lookupFirebaseUser(req, res, 'auth-admin');
  if (!fbUser) return false;

  try {
    if (fbUser.email?.toLowerCase() === 'amatec.electronica@gmail.com') {
      clearAuthFailures(adminKey);
      return true;
    }

    const encodedUid = encodeURIComponent(fbUser.localId);
    const adminCheckRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/admins/${encodedUid}`,
      {
        headers: { Authorization: `Bearer ${fbUser.idToken}` },
      }
    );
    if (adminCheckRes.ok) {
      const adminDoc = (await adminCheckRes.json()) as {
        fields?: { role?: { stringValue?: string } };
      };
      if (adminDoc.fields?.role?.stringValue === 'admin') {
        clearAuthFailures(adminKey);
        return true;
      }
    }

    recordAuthFailure(adminKey);
    res.status(403).json({ error: 'Acesso reservado a administradores autorizados.' });
    return false;
  } catch {
    res.status(500).json({ error: 'Falha ao validar credenciais administrativas.' });
    return false;
  }
}

function generateRequestCode(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AT-${year}-${rand}`;
}

interface IntakeInput {
  idempotencyKey?: string;
  source?: RequestSource;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email: string;
  clientType: 'particular' | 'empresa';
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
  serviceMode: 'domicilio' | 'oficina' | 'empresa';
  province?: string;
  municipality?: string;
  neighborhood?: string;
  address?: string;
  preferredDate: string;
  preferredPeriod: 'manha' | 'tarde' | 'flexivel';
  notes?: string;
  consentAccepted: boolean;
}

function registerErpIntake(input: IntakeInput): {
  record: QueuedIntake;
  deduplicated: boolean;
} {
  const key = sanitizeText(input.idempotencyKey, 128) || crypto.randomUUID();
  const existing = store.intakeQueue.find((r) => r.idempotencyKey === key);
  if (existing) {
    return { record: existing, deduplicated: true };
  }

  const record: QueuedIntake = {
    id: `req_${crypto.randomBytes(8).toString('hex')}`,
    requestCode: generateRequestCode(),
    idempotencyKey: key,
    source: input.source === 'AI_AGENT' ? 'AI_AGENT' : 'WEBSITE',
    fullName: sanitizeText(input.fullName, 120),
    phone: sanitizeText(input.phone, 32),
    whatsapp: sanitizeText(input.whatsapp || input.phone, 32),
    email: sanitizeText(input.email, 200),
    clientType: input.clientType === 'empresa' ? 'empresa' : 'particular',
    companyName: sanitizeText(input.companyName, 150),
    equipmentSlug: sanitizeText(input.equipmentSlug, 100) || 'outro-equipamento',
    equipmentName: sanitizeText(input.equipmentName, 140),
    equipmentCategory: sanitizeText(input.equipmentCategory, 100),
    brand: sanitizeText(input.brand, 80),
    model: sanitizeText(input.model, 80),
    serialNumber: sanitizeText(input.serialNumber, 80),
    problemDescription: sanitizeText(input.problemDescription, 2000),
    attachmentNames: Array.isArray(input.attachmentNames)
      ? input.attachmentNames.slice(0, 5).map((n) => sanitizeText(n, 120))
      : [],
    attachmentUrls: Array.isArray(input.attachmentUrls)
      ? input.attachmentUrls
          .slice(0, 5)
          .map((u) => sanitizeText(u, 400))
          .filter((u) => u.startsWith('/uploads/') || u.startsWith('https://'))
      : [],
    serviceMode:
      input.serviceMode === 'domicilio' || input.serviceMode === 'empresa'
        ? input.serviceMode
        : 'oficina',
    province: sanitizeText(input.province, 80) || 'Luanda',
    municipality: sanitizeText(input.municipality, 80),
    neighborhood: sanitizeText(input.neighborhood, 100),
    address: sanitizeText(input.address, 300),
    preferredDate: sanitizeText(input.preferredDate, 32),
    preferredPeriod:
      input.preferredPeriod === 'manha' || input.preferredPeriod === 'tarde'
        ? input.preferredPeriod
        : 'flexivel',
    notes: sanitizeText(input.notes, 1000),
    status: 'Pendente de confirmação',
    consentAccepted: Boolean(input.consentAccepted),
    createdAtIso: new Date().toISOString(),
    syncedToFirestore: false,
  };

  store.intakeQueue.unshift(record);
  store.metrics.bookingSubmits += 1;
  store.metrics.recentSources[record.source] = (store.metrics.recentSources[record.source] || 0) + 1;
  saveStore(store);
  dispatchErpWebhook('erp.request.created', record);

  return { record, deduplicated: false };
}

/** Grava o pedido em `bookings` do ERP. Idempotente (ID determinístico por idempotencyKey). */
async function syncIntakeToErp(rec: QueuedIntake): Promise<boolean> {
  if (rec.syncedToFirestore) return true;
  if (!isErpConfigured()) return false;
  try {
    const out = await writeBookingToErp(rec);
    rec.syncedToFirestore = true;
    rec.erpBookingId = out.id;
    rec.erpLastError = undefined;
    saveStore(store);
    return true;
  } catch (err) {
    rec.erpAttempts = (rec.erpAttempts || 0) + 1;
    rec.erpLastError = (err instanceof Error ? err.message : 'erro desconhecido').slice(0, 200);
    saveStore(store);
    console.warn(`Falha ao gravar pedido ${rec.requestCode} no ERP (tentativa ${rec.erpAttempts}): ${rec.erpLastError}`);
    return false;
  }
}

/** Reenvia pedidos e candidaturas que falharam. Corre em segundo plano; nunca duplica (ID determinístico). */
async function syncCareerApplicationToErp(
  rec: CareerApplicationRecord,
  canonicalBase: string
): Promise<boolean> {
  if (rec.syncedToErp) return true;
  if (!isErpConfigured()) return false;
  try {
    const signedDocUrls = (rec.documents || []).map((doc) => ({
      docId: doc.docId,
      kind: doc.kind,
      originalFilename: doc.originalFilename,
      signedUrl: buildSignedDocumentUrl(doc.docId, canonicalBase, 7 * 24 * 3600),
    }));
    const out = await writeCareerApplicationToErp(rec, signedDocUrls);
    rec.syncedToErp = true;
    rec.erpCandidateId = out.candidateId;
    rec.erpApplicationId = out.applicationId;
    if (out.internshipId) rec.erpInternshipId = out.internshipId;
    rec.erpLastError = undefined;
    saveStore(store);
    return true;
  } catch (err) {
    rec.erpAttempts = (rec.erpAttempts || 0) + 1;
    rec.erpLastError = (err instanceof Error ? err.message : 'erro desconhecido').slice(0, 200);
    saveStore(store);
    console.warn(
      `Falha ao gravar candidatura ${rec.applicationCode} no ERP (tentativa ${rec.erpAttempts}): ${rec.erpLastError}`
    );
    return false;
  }
}

function dispatchHrNotificationWebhook(event: string, payload: unknown): void {
  const hrUrl = (process.env.HR_NOTIFICATION_WEBHOOK_URL || '').trim();
  if (hrUrl && isSafeExternalHttpsUrl(hrUrl)) {
    const body = JSON.stringify({ event, timestamp: new Date().toISOString(), payload });
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'amatec-careers-notifier/1.0',
    };
    const secret = (process.env.ERP_WEBHOOK_SECRET || '').trim();
    if (secret) {
      headers['X-Amatec-Signature'] = crypto.createHmac('sha256', secret).update(body).digest('hex');
    }
    void fetch(hrUrl, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(4000),
    }).catch((err) => console.warn('Notificação RH externa falhou:', err));
  }
  dispatchErpWebhook(event, payload);
}

async function retryPendingErpSync(): Promise<void> {
  if (!isErpConfigured()) return;
  const pending = store.intakeQueue.filter((r) => !r.syncedToFirestore && (r.erpAttempts || 0) < 200).slice(0, 20);
  for (const rec of pending) {
    await syncIntakeToErp(rec);
  }
  const canonicalBase = ((process.env.APP_URL || '').trim() || 'https://amatec.ao').replace(/\/$/, '');
  const pendingCareers = store.careerApplications
    .filter((c) => !c.syncedToErp && (c.erpAttempts || 0) < 200)
    .slice(0, 20);
  for (const appRec of pendingCareers) {
    await syncCareerApplicationToErp(appRec, canonicalBase);
  }
}

/** Valida o token Cloudflare Turnstile. Sem TURNSTILE_SECRET a verificação fica desligada (só desenvolvimento). */
async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = (process.env.TURNSTILE_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('TURNSTILE_SECRET não definido: formulários sem captcha.');
    }
    return true;
  }
  const t = typeof token === 'string' ? token.slice(0, 2048) : '';
  if (!t) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: t, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    const d = (await r.json()) as { success?: boolean };
    return d.success === true;
  } catch {
    return false;
  }
}

// Gemini AI Client (Server-Side Only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const searchCatalogTool: FunctionDeclaration = {
  name: 'searchEquipmentCatalog',
  description:
    'Pesquisa no catálogo oficial da Ama Tec os equipamentos reparados e serviços técnicos disponíveis para confirmar cobertura, problemas comuns e o URL correcto do equipamento.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Termo de pesquisa, nome do equipamento ou serviço (ex: maquina de lavar, placa eletronica, pos, forno industrial).',
      },
    },
    required: ['query'],
  },
};

const elevateRequestToErpTool: FunctionDeclaration = {
  name: 'elevateRequestToErp',
  description:
    'Regista e eleva um pedido completo de assistência técnica directamente para o ERP Ama Tec após recolher os dados obrigatórios e o consentimento do cliente.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      fullName: { type: Type.STRING, description: 'Nome completo do cliente.' },
      phone: { type: Type.STRING, description: 'Número de telefone ou WhatsApp (+244...).' },
      email: { type: Type.STRING, description: 'Endereço de email do cliente.' },
      clientType: { type: Type.STRING, description: 'particular ou empresa.' },
      companyName: { type: Type.STRING, description: 'Nome da empresa, quando aplicável.' },
      equipmentSlug: { type: Type.STRING, description: 'Slug do equipamento do catálogo (ex: maquinas-lavar-roupa).' },
      equipmentName: { type: Type.STRING, description: 'Nome legível do equipamento.' },
      brand: { type: Type.STRING, description: 'Marca do equipamento.' },
      model: { type: Type.STRING, description: 'Modelo aproximado, se conhecido.' },
      problemDescription: { type: Type.STRING, description: 'Descrição técnica da avaria ou necessidade.' },
      serviceMode: { type: Type.STRING, description: 'domicilio, oficina ou empresa.' },
      province: { type: Type.STRING, description: 'Província (ex: Luanda).' },
      municipality: { type: Type.STRING, description: 'Município (ex: Talatona, Luanda, Viana).' },
      neighborhood: { type: Type.STRING, description: 'Bairro (ex: Golf 2, Maianga, Kilamba).' },
      address: { type: Type.STRING, description: 'Referência ou endereço completo.' },
      preferredDate: { type: Type.STRING, description: 'Data pretendida no formato YYYY-MM-DD.' },
      preferredPeriod: { type: Type.STRING, description: 'manha, tarde ou flexivel.' },
      consentAccepted: { type: Type.BOOLEAN, description: 'True apenas se o cliente confirmou autorização de contacto e tratamento de dados.' },
    },
    required: [
      'fullName',
      'phone',
      'email',
      'clientType',
      'equipmentName',
      'problemDescription',
      'serviceMode',
      'preferredDate',
      'preferredPeriod',
      'consentAccepted',
    ],
  },
};

function normalizeAssistantQuery(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\bair\s*freyer\b/g, 'air fryer')
    .replace(/\bairfryer\b/g, 'air fryer')
    .replace(/\bmicroondas\b/g, 'micro ondas')
    .replace(/\bnobreak\b/g, 'ups')
    .replace(/\bno\s+break\b/g, 'ups')
    .replace(/\bexaustor\b/g, 'exaustores')
    .replace(/\bfritadeira\b/g, 'air fryer')
    .replace(/\bforno\b/g, 'fornos')
    .replace(/\bfogao\b/g, 'fogoes')
    .replace(/\bbalanca\b/g, 'balancas')
    .replace(/\blavadora\b/g, 'lavar roupa')
    .replace(/\bsecadora\b/g, 'secar roupa')
    .replace(/\besteira\b/g, 'passadeira')
    .replace(/\bcafeteira\b/g, 'maquinas de cafe')
    .replace(/\btv\b/g, 'televisores')
    .replace(/\s+/g, ' ')
    .trim();
}

function executeCatalogSearch(queryText: string) {
  const q = normalizeAssistantQuery(queryText);
  const tokens = q.split(/\s+/).filter((w) => w.length > 1);

  const matchedCategories = UNIFIED_SERVICE_CATEGORIES.filter((cat) => {
    const hay = normalizeAssistantQuery(
      `${cat.id} ${cat.title} ${cat.shortTitle} ${cat.groupLabel} ${cat.description} ${cat.coveredEquipments.join(' ')} ${cat.commonProblems.join(' ')} ${cat.legacySlugs.join(' ')}`
    );
    return hay.includes(q) || tokens.some((w) => w.length > 2 && hay.includes(w));
  }).slice(0, 6);

  const matchedEquipments = EQUIPMENT_CATALOG.filter((item) => {
    const hay = normalizeAssistantQuery(
      `${item.name} ${item.categoryLabel} ${item.shortDescription} ${item.coveredTypes.join(' ')}`
    );
    return hay.includes(q) || tokens.some((w) => w.length > 2 && hay.includes(w));
  }).slice(0, 5);

  const matchedServices = SERVICES_CATALOG.filter((s) => {
    const hay = normalizeAssistantQuery(`${s.title} ${s.intro} ${s.coveredEquipments.join(' ')}`);
    return hay.includes(q) || tokens.some((w) => w.length > 2 && hay.includes(w));
  }).slice(0, 3);

  return {
    serviceTabs: matchedCategories.map((c) => ({
      id: c.id,
      number: c.number,
      title: c.title,
      group: c.groupLabel,
      url: `/servicos#${c.id}`,
      commonProblems: c.commonProblems,
      note: 'Não cobramos deslocação em Luanda. Orçamento apresentado antes da execução.',
    })),
    equipments: matchedEquipments.map((e) => ({
      slug: e.slug,
      name: e.name,
      category: e.categoryLabel,
      url: resolveLegacyServiceRedirectUrl(e.slug),
      commonProblems: e.commonProblems,
      note: 'A reparação depende sempre de avaliação técnica prévia.',
    })),
    services: matchedServices.map((s) => ({
      slug: s.slug,
      title: s.title,
      url: resolveLegacyServiceRedirectUrl(s.slug),
    })),
  };
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Enforce HTTPS redirect in production behind proxy (excluding local loopback healthchecks)
  if (isProd) {
    app.use((req, res, next) => {
      const rawProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
      const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
      const hostName = rawHost.split(':')[0].toLowerCase();
      const isLoopback = hostName === 'localhost' || hostName === '127.0.0.1' || hostName === '::1';
      if (rawProto === 'http' && !isLoopback && /^[a-z0-9.-]+(:\d+)?$/i.test(rawHost)) {
        res.redirect(301, `https://${rawHost}${req.originalUrl}`);
        return;
      }
      next();
    });
  }

  // Block direct HTTP access to sensitive dotfiles, logs, runtime stores, and Firestore rule/config specs
  app.use((req, res, next) => {
    const reqPath = (req.path || '/').toLowerCase();
    const isViteDevDep = !isProd && reqPath.startsWith('/node_modules/.vite/');
    if (
      !isViteDevDep &&
      (reqPath.includes('/.') ||
        reqPath.startsWith('/.') ||
        reqPath.endsWith('.log') ||
        reqPath.startsWith('/firestore.rules') ||
        reqPath.startsWith('/draft_firestore.rules') ||
        reqPath === '/firebase-blueprint.json' ||
        reqPath === '/security_spec.md' ||
        reqPath === '/walkthrough.md' ||
        reqPath.startsWith('/scripts/'))
    ) {
      res.status(404).send('Not found');
      return;
    }
    next();
  });

  // Global Security Headers applied before ALL routes (preserving AI Studio iframe preview compatibility)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    const scriptSrc = isProd
      ? "script-src 'self' https://challenges.cloudflare.com https://apis.google.com https://www.gstatic.com https://maps.googleapis.com https://maps.gstatic.com https://accounts.google.com"
      : "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://apis.google.com https://www.gstatic.com https://maps.googleapis.com https://maps.gstatic.com https://accounts.google.com";
    const connectSrc = isProd
      ? "connect-src 'self' https://*.googleapis.com wss://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://maps.googleapis.com https://maps.gstatic.com"
      : "connect-src 'self' ws: wss: https://*.googleapis.com wss://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://maps.googleapis.com https://maps.gstatic.com";
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        connectSrc,
        "worker-src 'self' blob:",
        "frame-src 'self' https://challenges.cloudflare.com https://accounts.google.com https://*.firebaseapp.com https://www.youtube.com https://www.youtube-nocookie.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com https://*.usercontent.goog",
      ].join('; ')
    );
    next();
  });

  // Admin Image Upload Route (up to 8MB JSON wrapper for 5MB images, strictly authenticated + magic-bytes verified)
  app.post('/api/admin/upload-image', express.json({ limit: '8mb' }), async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    try {
      if (!isPlainObject(req.body)) {
        res.status(400).json({ error: 'Payload inválido.' });
        return;
      }
      const body = req.body as {
        filename?: string;
        mimeType?: string;
        dataBase64?: string;
      };
      const mimeType = String(body.mimeType || '').toLowerCase().trim();
      const allowedMimes: Record<string, 'jpg' | 'png' | 'webp' | 'gif'> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif',
      };
      const ext = allowedMimes[mimeType];
      if (!ext) {
        res.status(400).json({
          error: 'Formato inválido. Utilize apenas JPG, PNG, WEBP ou GIF.',
        });
        return;
      }

      let rawBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
      const commaIdx = rawBase64.indexOf(',');
      if (commaIdx !== -1 && rawBase64.startsWith('data:')) {
        rawBase64 = rawBase64.slice(commaIdx + 1);
      }
      if (!rawBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(rawBase64)) {
        res.status(400).json({ error: 'Conteúdo da imagem ausente ou malformado.' });
        return;
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'A imagem deve ter no máximo 5 MB.' });
        return;
      }

      const detectedFormat = detectImageSignature(buffer);
      if (!detectedFormat || detectedFormat !== ext) {
        res.status(400).json({ error: 'A assinatura binária do ficheiro não corresponde a uma imagem válida.' });
        return;
      }

      const baseSlug = sanitizeText(body.filename || 'imagem', 40)
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/^-|-$/g, '') || 'imagem';

      const safeFilename = `${baseSlug}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detectedFormat}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Nome de ficheiro inválido.' });
        return;
      }
      let url = `/uploads/${safeFilename}`;
      if (isCloudinaryConfigured()) {
        url = await uploadImage(buffer, safeFilename.replace(/\.[^.]+$/, ''), mimeType);
      } else {
        fs.writeFileSync(targetPath, buffer);
      }

      res.status(201).json({
        ok: true,
        url,
        filename: safeFilename,
        size: buffer.length,
      });
    } catch (err) {
      console.error('Falha no envio de imagem:', err instanceof Error ? err.message : 'desconhecido');
      res.status(500).json({ error: 'Falha ao guardar a imagem.' });
    }
  });

  // Public Client Photo Attachment Upload (rate-limited, strict image MIME + magic bytes, max 5MB)
  app.post('/api/erp/upload-attachment', express.json({ limit: '8mb' }), (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`upload:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Limite temporário de envio de imagens atingido. Aguarde um minuto.' });
      return;
    }
    try {
      if (!isPlainObject(req.body)) {
        res.status(400).json({ error: 'Payload inválido.' });
        return;
      }
      const body = req.body as {
        filename?: string;
        mimeType?: string;
        dataBase64?: string;
      };
      const mimeType = String(body.mimeType || '').toLowerCase().trim();
      const allowedMimes: Record<string, 'jpg' | 'png' | 'webp'> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };
      const ext = allowedMimes[mimeType];
      if (!ext) {
        res.status(400).json({ error: 'Formato inválido. Utilize apenas JPG, PNG ou WEBP.' });
        return;
      }

      let rawBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
      const commaIdx = rawBase64.indexOf(',');
      if (commaIdx !== -1 && rawBase64.startsWith('data:')) {
        rawBase64 = rawBase64.slice(commaIdx + 1);
      }
      if (!rawBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(rawBase64)) {
        res.status(400).json({ error: 'Conteúdo da imagem ausente ou malformado.' });
        return;
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Cada fotografia deve ter no máximo 5 MB.' });
        return;
      }

      const detectedFormat = detectImageSignature(buffer);
      if (!detectedFormat || detectedFormat !== ext) {
        res.status(400).json({ error: 'A assinatura binária do ficheiro não corresponde a uma imagem válida.' });
        return;
      }

      const baseSlug = sanitizeText(body.filename || 'avaria', 32)
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/^-|-$/g, '') || 'avaria';

      const safeFilename = `client_${baseSlug}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detectedFormat}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Nome de ficheiro inválido.' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);

      res.status(201).json({
        ok: true,
        url: `/uploads/${safeFilename}`,
        filename: safeFilename,
        size: buffer.length,
      });
    } catch {
      res.status(500).json({ error: 'Falha ao guardar fotografia no servidor.' });
    }
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'");
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      },
    })
  );

  // List uploaded & built-in images for Admin gallery picker
  app.get('/api/admin/uploads', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    try {
      const uploadedFiles = fs.existsSync(UPLOADS_DIR)
        ? fs
            .readdirSync(UPLOADS_DIR)
            .filter((f) => /\.(jpg|jpeg|png|webp|gif)$/i.test(f))
            .map((f) => {
              const stat = fs.statSync(path.join(UPLOADS_DIR, f));
              return {
                filename: f,
                url: `/uploads/${f}`,
                size: stat.size,
                updatedAtIso: stat.mtime.toISOString(),
                _sortMs: stat.mtimeMs,
              };
            })
            .sort((a, b) => b._sortMs - a._sortMs)
            .map(({ _sortMs: _unused, ...item }) => item)
        : [];

      const builtInFiles = fs.existsSync(BUILTIN_IMAGES_DIR)
        ? fs
            .readdirSync(BUILTIN_IMAGES_DIR)
            .filter((f) => /\.(jpg|jpeg|png|webp|gif)$/i.test(f))
            .map((f) => ({
              filename: f,
              url: `/src/assets/images/${f}`,
            }))
        : [];

      // Imagens novas no Cloudinary primeiro; as antigas continuam no disco.
      const cloudFiles = await listImages().catch(() => []);

      res.json({ ok: true, uploaded: [...cloudFiles, ...uploadedFiles], builtIn: builtInFiles });
    } catch {
      res.status(500).json({ error: 'Erro ao listar biblioteca de imagens.' });
    }
  });

  app.delete('/api/admin/uploads/:filename', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_.-]+$/.test(filename) || filename.includes('..')) {
      res.status(400).json({ error: 'Nome de ficheiro inválido.' });
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Caminho inválido.' });
      return;
    }
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    } else if (!(isCloudinaryConfigured() && (await deleteImage(filename).catch(() => false)))) {
      res.status(404).json({ error: 'Imagem não encontrada.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin dynamic sitemap & SSR metadata sync (blog articles + published active jobs)
  app.post('/api/admin/seo-sync', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Payload inválido.' });
      return;
    }
    const body = req.body as { blogSlugs?: unknown; publishedJobs?: unknown };
    if (body.blogSlugs !== undefined) {
      const slugs = Array.isArray(body.blogSlugs)
        ? body.blogSlugs
            .map((s) => sanitizeText(s, 128).toLowerCase())
            .filter((s) => /^[a-z0-9_-]{3,128}$/.test(s))
            .slice(0, 200)
        : [];
      store.publishedBlogSlugs = Array.from(new Set(slugs));
    }
    if (Array.isArray(body.publishedJobs)) {
      store.publishedJobsSeo = body.publishedJobs
        .filter((j): j is Record<string, unknown> => isPlainObject(j))
        .slice(0, 150)
        .map((j): JobPostingRecord => {
          const oppType: JobPostingRecord['opportunityType'] =
            j.opportunityType === 'estagio-curricular' ||
            j.opportunityType === 'estagio-profissional' ||
            j.opportunityType === 'candidatura-espontanea'
              ? j.opportunityType
              : 'emprego';
          const schedule: JobPostingRecord['workSchedule'] =
            j.workSchedule === 'tempo-parcial' ||
            j.workSchedule === 'flexivel' ||
            j.workSchedule === 'estagio'
              ? j.workSchedule
              : 'tempo-integral';
          const jobStatus: JobPostingRecord['status'] =
            j.status === 'rascunho' || j.status === 'pausada' || j.status === 'encerrada'
              ? j.status
              : 'aberta';
          return {
            id: sanitizeText(j.id, 128),
            slug: sanitizeText(j.slug, 128).toLowerCase(),
            code: sanitizeText(j.code, 40),
            title: sanitizeText(j.title, 160),
            department: sanitizeText(j.department, 100),
            opportunityType: oppType,
            workSchedule: schedule,
            location: sanitizeText(j.location, 120) || 'Luanda',
            educationLevel: sanitizeText(j.educationLevel, 120),
            experienceLevel: sanitizeText(j.experienceLevel, 120),
            description: sanitizeText(j.description, 2000),
            responsibilities: [],
            requirements: [],
            headcount: Number(j.headcount) || 1,
            closingDate: sanitizeText(j.closingDate, 32),
            publishedAt: sanitizeText(j.publishedAt, 32),
            ogImageUrl: sanitizeText(j.ogImageUrl, 400),
            status: jobStatus,
            published: Boolean(j.published),
          };
        })
        .filter((j) => /^[a-z0-9_-]{3,128}$/.test(j.slug));
    }
    saveStore(store);
    res.json({
      ok: true,
      count: store.publishedBlogSlugs.length,
      jobsCount: store.publishedJobsSeo.length,
    });
  });

  // Health
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'amatec-erp-gateway',
      timestamp: new Date().toISOString(),
      erpConfigured: isErpConfigured(),
      erpPending: store.intakeQueue.filter((r) => !r.syncedToFirestore).length,
      captcha: Boolean((process.env.TURNSTILE_SECRET || '').trim()),
      persistentDataDir: Boolean(process.env.DATA_DIR),
    });
  });

  // Submit ERP request from Website form
  app.post('/api/erp/requests', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 25, 60_000)) {
      res.status(429).json({ error: 'Demasiados pedidos. Aguarde um minuto antes de tentar novamente.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (body.honeypot && String(body.honeypot).trim().length > 0) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }
    if (typeof body.formLoadedAt === 'number' && Number.isFinite(body.formLoadedAt)) {
      const dwellMs = Date.now() - body.formLoadedAt;
      if (dwellMs < 1200) {
        res.status(400).json({ error: 'Envio demasiado rápido. Verifique os dados e tente novamente.' });
        return;
      }
    }

    if (!(await verifyTurnstile(body.turnstileToken, req.ip || ''))) {
      res.status(400).json({ error: 'Verificação anti-spam falhou. Recarregue a página e tente novamente.' });
      return;
    }

    const fullName = sanitizeText(body.fullName, 120);
    const phone = sanitizeText(body.phone, 32);
    const email = sanitizeText(body.email, 200);
    const equipmentName = sanitizeText(body.equipmentName, 140);
    const problemDescription = sanitizeText(body.problemDescription, 2000);
    const preferredDate = sanitizeText(body.preferredDate, 32);
    const consentAccepted = body.consentAccepted === true;
    const rawMode = sanitizeText(body.serviceMode, 20);
    const rawPeriod = sanitizeText(body.preferredPeriod, 20);
    const rawClientType = sanitizeText(body.clientType, 20);

    if (rawMode && rawMode !== 'domicilio' && rawMode !== 'oficina' && rawMode !== 'empresa') {
      res.status(400).json({ error: 'Modalidade de atendimento inválida.' });
      return;
    }
    if (rawPeriod && rawPeriod !== 'manha' && rawPeriod !== 'tarde' && rawPeriod !== 'flexivel') {
      res.status(400).json({ error: 'Período preferido inválido.' });
      return;
    }
    if (rawClientType && rawClientType !== 'particular' && rawClientType !== 'empresa') {
      res.status(400).json({ error: 'Tipo de cliente inválido.' });
      return;
    }

    if (
      fullName.length < 2 ||
      digitsOnly(phone).length < 6 ||
      !EMAIL_REGEX.test(email) ||
      equipmentName.length < 2 ||
      problemDescription.length < 5 ||
      !ISO_DATE_REGEX.test(preferredDate) ||
      !consentAccepted
    ) {
      res.status(400).json({
        error: 'Preencha todos os campos obrigatórios com formato válido e aceite a Política de Privacidade.',
      });
      return;
    }

    const result = registerErpIntake({
      idempotencyKey: sanitizeText(body.idempotencyKey, 128),
      source: body.source === 'AI_AGENT' ? 'AI_AGENT' : 'WEBSITE',
      fullName,
      phone,
      whatsapp: sanitizeText(body.whatsapp, 32),
      email,
      clientType: rawClientType === 'empresa' ? 'empresa' : 'particular',
      companyName: sanitizeText(body.companyName, 150),
      equipmentSlug: sanitizeText(body.equipmentSlug, 100),
      equipmentName,
      equipmentCategory: sanitizeText(body.equipmentCategory, 100),
      brand: sanitizeText(body.brand, 80),
      model: sanitizeText(body.model, 80),
      serialNumber: sanitizeText(body.serialNumber, 80),
      problemDescription,
      attachmentNames: Array.isArray(body.attachmentNames) ? (body.attachmentNames as string[]) : [],
      attachmentUrls: Array.isArray(body.attachmentUrls) ? (body.attachmentUrls as string[]) : [],
      serviceMode: (rawMode as 'domicilio' | 'oficina' | 'empresa') || 'oficina',
      province: sanitizeText(body.province, 80),
      municipality: sanitizeText(body.municipality, 80),
      neighborhood: sanitizeText(body.neighborhood, 100),
      address: sanitizeText(body.address, 300),
      preferredDate,
      preferredPeriod: (rawPeriod as 'manha' | 'tarde' | 'flexivel') || 'flexivel',
      notes: sanitizeText(body.notes, 1000),
      consentAccepted,
    });

    if (process.env.NODE_ENV === 'production' && !isErpConfigured()) {
      // Falha fechada: em produção, sem ligação ao ERP o pedido não pode ser dado como registado.
      console.error('ERP_FIREBASE_* em falta: pedido recusado para não perder o lead.');
      res.status(503).json({
        error:
          'O registo online está temporariamente indisponível. Contacte-nos pelo WhatsApp para agendar a sua assistência.',
        requestCode: result.record.requestCode,
      });
      return;
    }

    if (isErpConfigured() && !result.record.syncedToFirestore) {
      const synced = await syncIntakeToErp(result.record);
      if (!synced) {
        // Não confirmamos sucesso ao cliente se o ERP não recebeu o pedido. O reenvio com a
        // mesma idempotencyKey (ou o retry em segundo plano) grava sem duplicar.
        res.status(503).json({
          error:
            'Não foi possível registar o pedido neste momento. Tente novamente dentro de instantes ou contacte-nos pelo WhatsApp.',
          queued: true,
          requestCode: result.record.requestCode,
        });
        return;
      }
    }

    res.status(result.deduplicated ? 200 : 201).json({
      ok: true,
      erpSynced: result.record.syncedToFirestore === true,
      deduplicated: result.deduplicated,
      requestCode: result.record.requestCode,
      status: result.record.status,
    });
  });

  // Contact form endpoints
  app.get('/api/contact', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    res.json({ ok: true, messages: store.contactMessages });
  });

  app.delete('/api/contact/:id', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const id = sanitizeText(req.params.id, 40);
    if (!/^MSG-[A-Z0-9]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificador de mensagem inválido.' });
      return;
    }
    const before = store.contactMessages.length;
    store.contactMessages = store.contactMessages.filter((m) => m.id !== id);
    if (store.contactMessages.length === before) {
      res.status(404).json({ error: 'Mensagem não encontrada.' });
      return;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 20, 60_000)) {
      res.status(429).json({ error: 'Demasiados envios. Aguarde um momento.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Envio inválido.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (body.honeypot && String(body.honeypot).trim().length > 0) {
      res.status(400).json({ error: 'Envio bloqueado.' });
      return;
    }
    if (typeof body.formLoadedAt === 'number' && Number.isFinite(body.formLoadedAt)) {
      const dwellMs = Date.now() - body.formLoadedAt;
      if (dwellMs < 1200) {
        res.status(400).json({ error: 'Envio demasiado rápido. Aguarde um segundo e tente novamente.' });
        return;
      }
    }
    if (!(await verifyTurnstile(body.turnstileToken, req.ip || ''))) {
      res.status(400).json({ error: 'Verificação anti-spam falhou. Recarregue a página e tente novamente.' });
      return;
    }
    const name = sanitizeText(body.name, 120);
    const contact = sanitizeText(body.contact, 120);
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 2000);
    const consent = body.consent === true;
    const idempotencyKey = sanitizeText(body.idempotencyKey, 128);

    if (name.length < 2 || contact.length < 5 || message.length < 5 || !consent) {
      res.status(400).json({ error: 'Complete todos os campos e aceite o consentimento de dados.' });
      return;
    }

    if (idempotencyKey) {
      const existing = store.contactMessages.find(
        (m) => (m as { idempotencyKey?: string }).idempotencyKey === idempotencyKey
      );
      if (existing) {
        res.status(200).json({ ok: true, protocol: existing.id, deduplicated: true });
        return;
      }
    }

    const msgId = `MSG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const msgRecord = {
      id: msgId,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      name,
      contact,
      subject,
      message,
      createdAtIso: new Date().toISOString(),
    };
    store.contactMessages.unshift(msgRecord);
    saveStore(store);
    dispatchErpWebhook('erp.contact.created', msgRecord);
    res.status(201).json({ ok: true, protocol: msgId });
  });

  // Metrics tracking (real aggregated operational data)
  app.post('/api/metrics/track', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`metrics:${ip}`, 120, 60_000)) {
      res.status(429).json({ error: 'Limite de métricas atingido.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Evento inválido.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const event = sanitizeText(body.event, 40);
    if (event !== 'pageview' && event !== 'whatsapp_click' && event !== 'ai_session') {
      res.status(400).json({ error: 'Tipo de evento inválido.' });
      return;
    }
    const rawPath = sanitizeText(body.path, 160);
    const pathUrl = rawPath.startsWith('/') ? rawPath.split('?')[0] : '/';
    const rawSlug = sanitizeText(body.equipmentSlug, 100);
    const equipmentSlug = /^[a-z0-9-]{2,100}$/i.test(rawSlug) ? rawSlug : '';
    const visitorId = sanitizeText(body.visitorId, 80);

    if (visitorId) {
      const hash = crypto.createHash('sha256').update(visitorId).digest('hex').slice(0, 16);
      if (!store.metrics.visitorHashes.includes(hash) && store.metrics.visitorHashes.length < 10000) {
        store.metrics.visitorHashes.push(hash);
      }
    }

    if (event === 'pageview') {
      store.metrics.totalPageViews += 1;
      if (pathUrl) {
        store.metrics.topPages[pathUrl] = (store.metrics.topPages[pathUrl] || 0) + 1;
      }
      if (equipmentSlug) {
        store.metrics.topEquipments[equipmentSlug] = (store.metrics.topEquipments[equipmentSlug] || 0) + 1;
      }
    } else if (event === 'whatsapp_click') {
      store.metrics.whatsappClicks += 1;
    } else if (event === 'ai_session') {
      store.metrics.aiSessions += 1;
    }

    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/metrics/summary', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const snapshot: ServerMetricsSnapshot = {
      totalPageViews: store.metrics.totalPageViews,
      uniqueVisitors: store.metrics.visitorHashes.length,
      whatsappClicks: store.metrics.whatsappClicks,
      bookingSubmits: store.metrics.bookingSubmits,
      aiSessions: store.metrics.aiSessions,
      topPages: store.metrics.topPages,
      topEquipments: store.metrics.topEquipments,
      recentSources: store.metrics.recentSources,
      pendingIntakeCount: store.intakeQueue.filter((i) => !i.syncedToFirestore).length,
    };
    res.json({ ok: true, metrics: snapshot });
  });

  // Public aggregated operational counters (strictly non-PII, rate-limited)
  app.get('/api/metrics/public', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`metrics_public:${ip}`, 60, 60_000)) {
      res.status(429).json({ error: 'Limite temporário atingido.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      updatedAt: new Date().toISOString(),
      metrics: {
        totalPageViews: store.metrics.totalPageViews,
        uniqueVisitors: store.metrics.visitorHashes.length,
        whatsappClicks: store.metrics.whatsappClicks,
        bookingSubmits: store.metrics.bookingSubmits,
      },
    });
  });

  // AI Agent Endpoint (Gemini Function Calling -> Catalog Search + ERP Intake Elevation)
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 30, 60_000)) {
      res.status(429).json({ error: 'Limite temporário de mensagens atingido. Aguarde um minuto.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'O serviço de inteligência artificial não está configurado no servidor.',
      });
      return;
    }

    try {
      const body = req.body as {
        messages?: unknown[];
        currentPath?: unknown;
      };
      const rawMessages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
      const messages = rawMessages
        .filter((m): m is { role?: unknown; text?: unknown } => isPlainObject(m) && typeof m.text === 'string')
        .map((m) => ({
          role: m.role === 'model' ? ('model' as const) : ('user' as const),
          text: sanitizeText(m.text, 2000),
        }))
        .filter((m) => m.text.length > 0);
      if (messages.length === 0) {
        res.status(400).json({ error: 'Mensagem vazia.' });
        return;
      }

      const rawCurrentPath = sanitizeText(body.currentPath, 120);
      const safeCurrentPath = rawCurrentPath.startsWith('/') ? rawCurrentPath.split('?')[0] : '/';

      const systemInstruction = `És o Assistente Técnico e Comercial IA oficial da AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU), localizada em Golf 2, Rua dos Príncipes, Luanda, Angola (WhatsApp +244 930 372 597, email geral@amatec.ao, NIF 5001399837, seg–sex 08h00–17h30 e sáb 08h30–13h00).
Política comercial oficial: Não cobramos taxa de deslocação em Luanda. O orçamento é apresentado sempre antes da execução.
Todos os ${UNIFIED_SERVICE_CATEGORIES.length} serviços estão separados em abas individuais em /servicos#<id> (por exemplo: /servicos#air-fryer, /servicos#micro-ondas, /servicos#fornos-eletricos, /servicos#maquinas-lavar-roupa, /servicos#maquinas-secar-roupa, /servicos#maquinas-lavar-loica, /servicos#maquinas-cafe, /servicos#televisores-imagem, /servicos#computadores, /servicos#impressoras-termicas, /servicos#balancas, /servicos#equipamentos-pos, /servicos#ups).
Responde sempre em Português de Angola claro, educado, técnico e objectivo.
As tuas 3 funções principais são:
1. Analisar o problema relatado pelo visitante, pesquisar o equipamento/serviço no catálogo oficial usando 'searchEquipmentCatalog', partilhar o link exacto da aba (/servicos#<id>) e orientar sobre segurança eléctrica e se o atendimento é ao domicílio, oficina ou empresa.
2. Nunca afirmar que todos os modelos/marcas têm reparação garantida: explicar sempre que a disponibilidade depende da avaliação técnica e que o orçamento é apresentado antes da execução.
3. Recolher de forma natural os dados do cliente quando este quiser agendar ou pedir assistência (nome completo, telefone/WhatsApp, email, particular ou empresa, equipamento, descrição da avaria, modalidade domicilio/oficina/empresa, município/bairro em Luanda, data YYYY-MM-DD, período manha/tarde/flexivel e confirmação expressa de consentimento dos dados) e elevar o pedido directamente para o ERP usando 'elevateRequestToErp'.
Página actual do visitante: ${safeCurrentPath}`;

      const contents: Content[] = messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const tools = [{ functionDeclarations: [searchCatalogTool, elevateRequestToErpTool] }];

      let response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction,
          tools,
        },
      });

      const createdRequests: PendingServerIntake[] = [];
      const suggestedLinks: { label: string; url: string }[] = [];

      // Handle up to 3 tool-call rounds cleanly
      let round = 0;
      while (response.functionCalls && response.functionCalls.length > 0 && round < 3) {
        round += 1;
        const previousContent = response.candidates?.[0]?.content;
        if (!previousContent) break;

        const toolParts: {
          functionResponse: { id?: string; name: string; response: Record<string, unknown> };
        }[] = [];

        for (const call of response.functionCalls) {
          if (call.name === 'searchEquipmentCatalog') {
            const args = (call.args || {}) as { query?: string };
            const searchRes = executeCatalogSearch(String(args.query || ''));
            const seenSuggestedUrls = new Set(suggestedLinks.map((l) => l.url));
            for (const tab of searchRes.serviceTabs.slice(0, 3)) {
              if (!seenSuggestedUrls.has(tab.url)) {
                seenSuggestedUrls.add(tab.url);
                suggestedLinks.push({ label: tab.title, url: tab.url });
              }
            }
            for (const eq of searchRes.equipments.slice(0, 2)) {
              if (!seenSuggestedUrls.has(eq.url)) {
                seenSuggestedUrls.add(eq.url);
                suggestedLinks.push({ label: eq.name, url: eq.url });
              }
            }
            toolParts.push({
              functionResponse: {
                id: call.id,
                name: 'searchEquipmentCatalog',
                response: searchRes,
              },
            });
          } else if (call.name === 'elevateRequestToErp') {
            const args = (call.args || {}) as Record<string, unknown>;
            if (args.consentAccepted !== true) {
              toolParts.push({
                functionResponse: {
                  id: call.id,
                  name: 'elevateRequestToErp',
                  response: {
                    ok: false,
                    error: 'É obrigatório obter consentimento explícito do cliente para o tratamento dos dados antes de enviar ao ERP.',
                  },
                },
              });
            } else if (
              String(args.fullName || '').trim().length < 2 ||
              digitsOnly(String(args.phone || '')).length < 6 ||
              !EMAIL_REGEX.test(String(args.email || '').trim()) ||
              String(args.problemDescription || '').trim().length < 5 ||
              String(args.equipmentName || '').trim().length < 2 ||
              !/^\d{4}-\d{2}-\d{2}$/.test(String(args.preferredDate || '').trim())
            ) {
              toolParts.push({
                functionResponse: {
                  id: call.id,
                  name: 'elevateRequestToErp',
                  response: {
                    ok: false,
                    error: 'Dados incompletos: peça ao cliente nome completo, telefone, email válido, equipamento, descrição da avaria e data (AAAA-MM-DD).',
                  },
                },
              });
            } else {
              const aiKey = crypto
                .createHash('sha1')
                .update(`${digitsOnly(String(args.phone || ''))}|${String(args.equipmentName || '')}|${String(args.preferredDate || '')}`)
                .digest('hex');
              const intake = registerErpIntake({
                idempotencyKey: `ai_${aiKey}`,
                source: 'AI_AGENT',
                fullName: String(args.fullName || ''),
                phone: String(args.phone || ''),
                whatsapp: String(args.phone || ''),
                email: String(args.email || ''),
                clientType: args.clientType === 'empresa' ? 'empresa' : 'particular',
                companyName: String(args.companyName || ''),
                equipmentSlug: String(args.equipmentSlug || 'equipamento-geral'),
                equipmentName: String(args.equipmentName || 'Equipamento Electrónico'),
                brand: String(args.brand || ''),
                model: String(args.model || ''),
                problemDescription: String(args.problemDescription || ''),
                serviceMode: (args.serviceMode as 'domicilio' | 'oficina' | 'empresa') || 'oficina',
                province: String(args.province || 'Luanda'),
                municipality: String(args.municipality || ''),
                neighborhood: String(args.neighborhood || ''),
                address: String(args.address || ''),
                preferredDate: String(args.preferredDate).trim(),
                preferredPeriod: (args.preferredPeriod as 'manha' | 'tarde' | 'flexivel') || 'flexivel',
                consentAccepted: true,
              });
              const aiSynced = isErpConfigured() ? await syncIntakeToErp(intake.record) : true;
              if (!aiSynced) {
                toolParts.push({
                  functionResponse: {
                    id: call.id,
                    name: 'elevateRequestToErp',
                    response: {
                      ok: false,
                      error: 'O pedido não pôde ser registado agora. Peça ao cliente para contactar a Ama Tec pelo WhatsApp.',
                    },
                  },
                });
                continue;
              }
              createdRequests.push(intake.record);
              suggestedLinks.push({ label: 'Acompanhar assistência', url: '/portal-cliente' });
              toolParts.push({
                functionResponse: {
                  id: call.id,
                  name: 'elevateRequestToErp',
                  response: {
                    ok: true,
                    requestCode: intake.record.requestCode,
                    status: intake.record.status,
                    source: 'AI_AGENT',
                  },
                },
              });
            }
          }
        }

        contents.push(previousContent);
        contents.push({ role: 'user', parts: toolParts });

        response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents,
          config: {
            systemInstruction,
            tools,
          },
        });
      }

      const createdItem = createdRequests[0]
        ? {
            requestCode: createdRequests[0].requestCode,
            equipmentName: createdRequests[0].equipmentName,
            status: createdRequests[0].status,
          }
        : null;

      res.json({
        ok: true,
        reply: response.text || 'Como posso ajudar com o seu equipamento hoje?',
        createdRequest: createdItem,
        suggestedLinks,
      });
    } catch (err) {
      console.error('Erro no Agente IA Ama Tec:', err instanceof Error ? err.message : 'desconhecido');
      res.status(500).json({
        error: 'Não foi possível processar a análise IA neste momento.',
      });
    }
  });

  // Resolve real Google Maps share/short links safely for the CMS Admin tab (SSRF-hardened allowlist)
  app.post('/api/maps/resolve', express.json({ limit: '16kb' }), async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`maps-resolve:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Demasiados pedidos de resolução de mapa. Aguarde um minuto.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }
    const rawUrl = sanitizeText((req.body as { url?: unknown }).url, 600);
    const initialSafe = safeGoogleMapsHref(rawUrl);
    if (!initialSafe) {
      res.status(400).json({
        error: 'Insira um link HTTPS válido do Google Maps (google.com/maps, maps.google.com ou maps.app.goo.gl).',
      });
      return;
    }

    let currentUrl = initialSafe;
    try {
      const initialParsed = parseGoogleMapsUrl(initialSafe);
      if (initialParsed.isShortLink) {
        for (let hop = 0; hop < 5; hop += 1) {
          if (!isSafeExternalHttpsUrl(currentUrl)) break;
          const host = new URL(currentUrl).hostname.toLowerCase().replace(/^www\./, '');
          const isGoogleHost =
            host === 'maps.app.goo.gl' ||
            host === 'goo.gl' ||
            /^maps\.google\.[a-z.]{2,10}$/.test(host) ||
            /^google\.[a-z.]{2,10}$/.test(host);
          if (!isGoogleHost) break;

          const resp = await fetch(currentUrl, {
            method: 'GET',
            redirect: 'manual',
            headers: { 'User-Agent': 'amatec-maps-resolver/1.0' },
            signal: AbortSignal.timeout(5000),
          });
          const loc = resp.headers.get('location');
          if (resp.status >= 300 && resp.status < 400 && loc) {
            const nextUrl = new URL(loc, currentUrl).toString();
            const safeNext = safeGoogleMapsHref(nextUrl) || (isSafeExternalHttpsUrl(nextUrl) ? nextUrl : null);
            if (!safeNext) break;
            const nextHost = new URL(safeNext).hostname.toLowerCase().replace(/^www\./, '');
            const allowedHop =
              nextHost === 'maps.app.goo.gl' ||
              nextHost === 'goo.gl' ||
              /^maps\.google\.[a-z.]{2,10}$/.test(nextHost) ||
              /^google\.[a-z.]{2,10}$/.test(nextHost);
            if (!allowedHop) break;
            currentUrl = safeNext;
            continue;
          }
          break;
        }
      }

      const finalSafe = safeGoogleMapsHref(currentUrl) || initialSafe;
      const parsed = parseGoogleMapsUrl(finalSafe);
      res.json({
        ok: true,
        resolvedUrl: finalSafe,
        parsed,
      });
    } catch {
      res.json({
        ok: true,
        resolvedUrl: initialSafe,
        parsed: parseGoogleMapsUrl(initialSafe),
      });
    }
  });

  // =====================================================================
  // AMA TEC CARREIRAS — API privada de recrutamento, estágios e ERP RH
  // =====================================================================

  const getCareersCanonicalBase = () => {
    const raw = (process.env.APP_URL || '').trim();
    if (raw && isSafeExternalHttpsUrl(raw) && !raw.includes('MY_APP_URL')) {
      return raw.replace(/\/$/, '');
    }
    return 'https://amatec.ao';
  };

  // Upload privado de documentos de candidatura (CV PDF obrigatório + anexos opcionais)
  app.post(
    '/api/careers/upload-document',
    express.json({ limit: '8mb' }),
    (req: Request, res: Response) => {
      const ip = req.ip || 'unknown';
      if (!checkRateLimit(`careers-upload:${ip}`, 20, 60_000)) {
        res.status(429).json({ error: 'Limite temporário de envio de documentos atingido. Aguarde um minuto.' });
        return;
      }
      try {
        if (!isPlainObject(req.body)) {
          res.status(400).json({ error: 'Payload inválido.' });
          return;
        }
        const body = req.body as {
          filename?: unknown;
          mimeType?: unknown;
          kind?: unknown;
          dataBase64?: unknown;
        };

        const rawKind = sanitizeText(body.kind, 24).toLowerCase();
        const kind: StoredCareerDocumentMeta['kind'] =
          rawKind === 'cv' ||
          rawKind === 'certificado' ||
          rawKind === 'carta' ||
          rawKind === 'declaracao'
            ? rawKind
            : 'outro';

        const mimeType = sanitizeText(body.mimeType, 120).toLowerCase();
        let rawBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
        const commaIdx = rawBase64.indexOf(',');
        if (commaIdx !== -1 && rawBase64.startsWith('data:')) {
          rawBase64 = rawBase64.slice(commaIdx + 1);
        }
        if (!rawBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(rawBase64)) {
          res.status(400).json({ error: 'Conteúdo do documento ausente ou malformado.' });
          return;
        }

        const buffer = Buffer.from(rawBase64, 'base64');
        if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
          res.status(400).json({ error: 'Cada documento deve ter no máximo 5 MB.' });
          return;
        }

        const format = detectCareerDocumentSignature(buffer, mimeType);
        if (!format) {
          res.status(400).json({
            error:
              'Formato não aceite ou assinatura binária inválida. Utilize PDF (obrigatório para CV), DOCX, JPG ou PNG.',
          });
          return;
        }
        if (kind === 'cv' && format !== 'pdf') {
          res.status(400).json({
            error: 'O Curriculum Vitae principal deve ser enviado exclusivamente em formato PDF.',
          });
          return;
        }

        const originalFilename = sanitizeText(body.filename, 140) || `documento.${format}`;
        const docId = `cdoc_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
        const filenameOnDisk = `${docId}.${format}`;
        const targetPath = path.resolve(CAREERS_PRIVATE_DOCS_DIR, filenameOnDisk);
        if (!targetPath.startsWith(CAREERS_PRIVATE_DOCS_DIR + path.sep)) {
          res.status(400).json({ error: 'Nome de ficheiro inválido.' });
          return;
        }

        fs.writeFileSync(targetPath, buffer, { mode: 0o600 });

        const finalMime =
          format === 'pdf'
            ? 'application/pdf'
            : format === 'docx'
              ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
              : format === 'png'
                ? 'image/png'
                : 'image/jpeg';

        store.careerDocuments[docId] = {
          docId,
          filenameOnDisk,
          originalFilename,
          kind,
          mimeType: finalMime,
          size: buffer.length,
          uploadedAtIso: new Date().toISOString(),
        };
        saveStore(store);

        res.status(201).json({
          ok: true,
          docId,
          kind,
          originalFilename,
          mimeType: finalMime,
          size: buffer.length,
          uploadedAtIso: store.careerDocuments[docId].uploadedAtIso,
        });
      } catch {
        res.status(500).json({ error: 'Falha ao guardar documento no cofre privado.' });
      }
    }
  );

  // Download privado de documento de candidatura (apenas Administrador autenticado OU URL temporário assinado)
  app.get('/api/careers/documents/:docId', async (req: Request, res: Response) => {
    setNoStoreHeaders(res);
    const docId = sanitizeText(req.params.docId, 80);
    if (!/^cdoc_[a-zA-Z0-9_]+$/.test(docId)) {
      res.status(400).json({ error: 'Identificador de documento inválido.' });
      return;
    }

    const tokenParam = sanitizeText(req.query.token, 128);
    const expParam = Number(req.query.exp);
    const hasSignedAccess =
      Boolean(tokenParam && Number.isFinite(expParam)) &&
      verifySignedDocumentToken(docId, expParam, tokenParam);

    if (!hasSignedAccess) {
      if (!(await verifyAdminBearer(req, res))) return;
    }

    const meta = store.careerDocuments[docId];
    if (!meta) {
      res.status(404).json({ error: 'Documento não encontrado.' });
      return;
    }

    const filePath = path.resolve(CAREERS_PRIVATE_DOCS_DIR, meta.filenameOnDisk);
    if (!filePath.startsWith(CAREERS_PRIVATE_DOCS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Ficheiro indisponível.' });
      return;
    }

    const safeDownloadName = meta.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
    res.sendFile(filePath);
  });

  // Submissão completa de candidatura (Vaga, Estágio Curricular, Estágio Profissional ou Espontânea)
  app.post('/api/careers/applications', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`careers-apply:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Demasiados envios seguidos. Aguarde um minuto e tente novamente.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (body.honeypot && String(body.honeypot).trim().length > 0) {
      res.status(400).json({ error: 'Envio bloqueado pela protecção anti-spam.' });
      return;
    }
    if (typeof body.formLoadedAt === 'number' && Number.isFinite(body.formLoadedAt)) {
      const dwellMs = Date.now() - body.formLoadedAt;
      if (dwellMs < 1200) {
        res.status(400).json({ error: 'Submissão demasiado rápida. Verifique os dados e tente novamente.' });
        return;
      }
    }
    if (!(await verifyTurnstile(body.turnstileToken, ip))) {
      res.status(400).json({ error: 'Verificação anti-spam falhou. Recarregue a página e tente novamente.' });
      return;
    }

    const idempotencyKey = sanitizeText(body.idempotencyKey, 128) || crypto.randomUUID();
    const existingByIdem = store.careerApplications.find(
      (a) => a.idempotencyKey === idempotencyKey
    );
    if (existingByIdem) {
      res.status(200).json({
        ok: true,
        deduplicated: true,
        applicationCode: existingByIdem.applicationCode,
        status: existingByIdem.status,
        createdAtIso: existingByIdem.createdAtIso,
        channelSource: existingByIdem.channelSource,
        erpSynced: existingByIdem.syncedToErp === true,
      });
      return;
    }

    const rawKind = sanitizeText(body.applicationKind, 40);
    const applicationKind: CareerOpportunityType =
      rawKind === 'emprego' ||
      rawKind === 'estagio-curricular' ||
      rawKind === 'estagio-profissional' ||
      rawKind === 'candidatura-espontanea'
        ? rawKind
        : 'candidatura-espontanea';

    const fullName = sanitizeText(body.fullName, 140);
    const email = sanitizeText(body.email, 200).toLowerCase();
    const phone = sanitizeText(body.phone, 32);
    const whatsapp = sanitizeText(body.whatsapp, 32) || phone;
    const province = sanitizeText(body.province, 80) || 'Luanda';
    const municipality = sanitizeText(body.municipality, 80);
    const neighborhood = sanitizeText(body.neighborhood, 100);
    const linkedinOrPortfolio = sanitizeText(body.linkedinOrPortfolio, 300);

    const educationLevel = sanitizeText(body.educationLevel, 120);
    const courseOrField = sanitizeText(body.courseOrField, 140);
    const institution = sanitizeText(body.institution, 160);
    const rawGradStatus = sanitizeText(body.graduationStatus, 32);
    const graduationStatus =
      rawGradStatus === 'a-frequentar' || rawGradStatus === 'interrompido'
        ? rawGradStatus
        : 'concluido';
    const graduationYear = sanitizeText(body.graduationYear, 16);

    const noPriorExperience = body.noPriorExperience === true;
    const rawExperiences = Array.isArray(body.experiences) ? body.experiences.slice(0, 10) : [];
    const experiences: CareerExperienceEntry[] = rawExperiences
      .filter((e): e is Record<string, unknown> => isPlainObject(e))
      .map((e) => ({
        company: sanitizeText(e.company, 140),
        role: sanitizeText(e.role, 120),
        period: sanitizeText(e.period, 80),
        activities: sanitizeText(e.activities, 600),
      }))
      .filter((e) => e.company.length >= 2 && e.role.length >= 2);

    const technicalSkills = Array.isArray(body.technicalSkills)
      ? body.technicalSkills.map((s) => sanitizeText(s, 60)).filter(Boolean).slice(0, 25)
      : [];
    const behavioralSkills = Array.isArray(body.behavioralSkills)
      ? body.behavioralSkills.map((s) => sanitizeText(s, 60)).filter(Boolean).slice(0, 20)
      : [];
    const toolsAndSoftware = sanitizeText(body.toolsAndSoftware, 300);
    const availability = sanitizeText(body.availability, 120) || 'Imediata';
    const motivationalSummary = sanitizeText(body.motivationalSummary, 2000);
    const interestArea = sanitizeText(body.interestArea, 120);

    const jobId = sanitizeText(body.jobId, 128);
    const jobSlug = sanitizeText(body.jobSlug, 128).toLowerCase();
    const jobCode = sanitizeText(body.jobCode, 40);
    const jobTitle = sanitizeText(body.jobTitle, 160);
    const channelSource = sanitizeText(body.channelSource, 60) || 'WEBSITE';

    const applicationConsentAccepted = body.applicationConsentAccepted === true;
    const talentPoolConsentAccepted = body.talentPoolConsentAccepted === true;

    const rawDocs = Array.isArray(body.documentIds) ? body.documentIds.slice(0, 8) : [];
    const documents: CareerDocumentAttachment[] = [];
    for (const dIdRaw of rawDocs) {
      const dId = sanitizeText(dIdRaw, 80);
      const storedMeta = store.careerDocuments[dId];
      if (storedMeta) {
        documents.push({
          docId: storedMeta.docId,
          kind: storedMeta.kind,
          originalFilename: storedMeta.originalFilename,
          mimeType: storedMeta.mimeType,
          size: storedMeta.size,
          uploadedAtIso: storedMeta.uploadedAtIso,
        });
      }
    }

    const hasCvPdf = documents.some((d) => d.kind === 'cv' && d.mimeType === 'application/pdf');
    if (
      fullName.length < 2 ||
      !EMAIL_REGEX.test(email) ||
      normalizePhoneDigits(phone).length < 6 ||
      interestArea.length < 2 ||
      educationLevel.length < 2 ||
      courseOrField.length < 2 ||
      institution.length < 2 ||
      !hasCvPdf ||
      !applicationConsentAccepted
    ) {
      res.status(400).json({
        error:
          'Preencha os dados pessoais, formação académica, anexe o CV em PDF e aceite o consentimento de candidatura.',
      });
      return;
    }

    // Bloqueia candidaturas a vaga encerrada ou expirada conhecida
    if (jobSlug) {
      const matchedJob = store.publishedJobsSeo.find((j) => j.slug === jobSlug);
      if (matchedJob && !isJobPubliclyActive(matchedJob)) {
        res.status(410).json({
          error: 'Esta vaga foi encerrada e já não aceita novas candidaturas.',
        });
        return;
      }
    }

    // Deduplicação por email/telefone + vaga ou tipo/área nos últimos 7 dias
    const duplicate = findDuplicateCareerApplication(store.careerApplications, {
      email,
      phone,
      applicationKind,
      jobSlug: jobSlug || undefined,
      interestArea,
    });
    if (duplicate) {
      res.status(409).json({
        error: `Já existe uma candidatura recente registada para esta oportunidade (${duplicate.applicationCode}). Pode acompanhar o estado no portal de acompanhamento.`,
        existingCode: duplicate.applicationCode,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const newApp: CareerApplicationRecord = {
      id: `cand_${crypto.randomBytes(8).toString('hex')}`,
      applicationCode: generateApplicationCode(),
      idempotencyKey,
      applicationKind,
      ...(jobId ? { jobId } : {}),
      ...(jobSlug ? { jobSlug } : {}),
      ...(jobCode ? { jobCode } : {}),
      ...(jobTitle ? { jobTitle } : {}),
      interestArea,
      channelSource,
      fullName,
      email,
      phone,
      whatsapp,
      province,
      municipality,
      neighborhood,
      linkedinOrPortfolio,
      educationLevel,
      courseOrField,
      institution,
      graduationStatus,
      graduationYear,
      noPriorExperience,
      experiences: noPriorExperience ? [] : experiences,
      technicalSkills,
      behavioralSkills,
      toolsAndSoftware,
      availability,
      motivationalSummary,
      documents,
      applicationConsentAccepted: true,
      talentPoolConsentAccepted,
      status: 'Candidatura recebida',
      nextStepNote:
        'A equipa de Recursos Humanos da Ama Tec recebeu a sua candidatura e irá iniciar a triagem curricular.',
      candidateMessages: [
        {
          id: `msg_${crypto.randomBytes(4).toString('hex')}`,
          message: `Candidatura ${
            jobTitle ? `para "${jobTitle}"` : `(${interestArea})`
          } registada com sucesso através do canal ${channelSource}.`,
          createdAtIso: nowIso,
          authorLabel: 'Ama Tec RH',
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      syncedToErp: false,
    };

    if (process.env.NODE_ENV === 'production' && !isErpConfigured()) {
      console.error('ERP_FIREBASE_* em falta: candidatura recusada em produção.');
      res.status(503).json({
        error:
          'O portal de recrutamento integrado ao Ama Tec 365 está temporariamente indisponível. Envie o seu CV para geral@amatec.ao.',
      });
      return;
    }

    store.careerApplications.unshift(newApp);
    saveStore(store);

    const base = getCareersCanonicalBase();
    const signedDocUrls = newApp.documents.map((doc) => ({
      docId: doc.docId,
      kind: doc.kind,
      originalFilename: doc.originalFilename,
      signedUrl: buildSignedDocumentUrl(doc.docId, base, 7 * 24 * 3600),
    }));

    dispatchHrNotificationWebhook('erp.career_application.created', {
      applicationCode: newApp.applicationCode,
      applicationKind: newApp.applicationKind,
      jobTitle: newApp.jobTitle || '',
      interestArea: newApp.interestArea,
      channelSource: newApp.channelSource,
      fullName: newApp.fullName,
      email: newApp.email,
      phone: newApp.phone,
      talentPoolConsentAccepted: newApp.talentPoolConsentAccepted,
      documentLinks: signedDocUrls,
      createdAtIso: newApp.createdAtIso,
      notifyEmail: CAREERS_BRAND.email,
    });

    if (isErpConfigured()) {
      const synced = await syncCareerApplicationToErp(newApp, base);
      if (!synced) {
        res.status(503).json({
          error:
            'Não foi possível concluir a sincronização com o Ama Tec 365 neste momento. Tente novamente dentro de instantes.',
          applicationCode: newApp.applicationCode,
        });
        return;
      }
    }

    res.status(201).json({
      ok: true,
      applicationCode: newApp.applicationCode,
      status: newApp.status,
      createdAtIso: newApp.createdAtIso,
      channelSource: newApp.channelSource,
      erpSynced: newApp.syncedToErp === true,
    });
  });

  // Pedido de código OTP para acompanhamento seguro de candidatura
  app.post('/api/careers/track/request-otp', (req: Request, res: Response) => {
    setNoStoreHeaders(res);
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`careers-otp-req:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Demasiados pedidos de verificação. Aguarde um minuto.' });
      return;
    }
    const lockKey = `careers-track-lock:${ip}`;
    const retryAfterSec = isAuthLockedOut(lockKey);
    if (retryAfterSec > 0) {
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: 'Demasiadas tentativas falhadas. Aguarde antes de tentar novamente.' });
      return;
    }

    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }
    const body = req.body as { applicationCode?: unknown; contact?: unknown };
    const applicationCode = sanitizeText(body.applicationCode, 40).toUpperCase();
    const contact = sanitizeText(body.contact, 200).toLowerCase();

    if (!/^AT-CAND-\d{4}-[A-F0-9]{6}$/.test(applicationCode) || contact.length < 5) {
      recordAuthFailure(lockKey);
      res.status(400).json({
        error: 'Introduza um código de candidatura válido (ex.: AT-CAND-2026-XXXXXX) e o email ou telefone registado.',
      });
      return;
    }

    const found = store.careerApplications.find((a) => a.applicationCode === applicationCode);
    const contactDigits = normalizePhoneDigits(contact);
    const matched =
      found &&
      (found.email.toLowerCase() === contact ||
        (contactDigits.length >= 6 &&
          (normalizePhoneDigits(found.phone) === contactDigits ||
            normalizePhoneDigits(found.whatsapp) === contactDigits)));

    if (!matched || !found) {
      recordAuthFailure(lockKey);
      res.status(404).json({
        error: 'Não encontrámos nenhuma candidatura correspondente ao código e contacto indicados.',
      });
      return;
    }

    clearAuthFailures(lockKey);
    const otp = generateCandidateOtp();
    const salt = crypto.randomBytes(8).toString('hex');
    const hash = hashCandidateOtp(otp, salt);
    store.careerOtpChallenges[applicationCode] = {
      salt,
      hash,
      expiresAt: Date.now() + 10 * 60_000,
      attempts: 0,
    };
    saveStore(store);

    const hasNotificationRelay = Boolean((process.env.HR_NOTIFICATION_WEBHOOK_URL || '').trim());
    if (hasNotificationRelay) {
      dispatchHrNotificationWebhook('erp.career_otp.requested', {
        applicationCode,
        email: found.email,
        phone: found.phone,
        otp,
        expiresMinutes: 10,
      });
    }

    const isEmailContact = contact.includes('@');
    const maskedDestination = isEmailContact
      ? maskEmailForDisplay(found.email)
      : maskPhoneForDisplay(found.phone);

    res.json({
      ok: true,
      applicationCode,
      maskedDestination,
      expiresMinutes: 10,
      deliveryMode: hasNotificationRelay ? 'external_channel' : 'portal_verification',
      ...(hasNotificationRelay ? {} : { verificationCodePreview: otp }),
    });
  });

  // Validação do OTP e retorno exclusivo de campos públicos autorizados ao candidato
  app.post('/api/careers/track/verify', (req: Request, res: Response) => {
    setNoStoreHeaders(res);
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`careers-otp-verify:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Demasiadas tentativas. Aguarde um minuto.' });
      return;
    }
    const lockKey = `careers-verify-lock:${ip}`;
    const retryAfterSec = isAuthLockedOut(lockKey);
    if (retryAfterSec > 0) {
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: 'Bloqueio temporário por tentativas inválidas. Aguarde antes de tentar novamente.' });
      return;
    }

    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }
    const body = req.body as { applicationCode?: unknown; otp?: unknown };
    const applicationCode = sanitizeText(body.applicationCode, 40).toUpperCase();
    const otp = sanitizeText(body.otp, 12);

    const challenge = store.careerOtpChallenges[applicationCode];
    if (!challenge || challenge.expiresAt < Date.now()) {
      recordAuthFailure(lockKey);
      res.status(401).json({ error: 'Código OTP expirado ou inválido. Solicite um novo código.' });
      return;
    }
    if (challenge.attempts >= 5) {
      delete store.careerOtpChallenges[applicationCode];
      saveStore(store);
      recordAuthFailure(lockKey);
      res.status(429).json({ error: 'Número máximo de tentativas excedido. Solicite um novo OTP.' });
      return;
    }

    if (!verifyCandidateOtp(otp, challenge.salt, challenge.hash)) {
      challenge.attempts += 1;
      saveStore(store);
      recordAuthFailure(lockKey);
      res.status(401).json({ error: 'Código de verificação incorrecto.' });
      return;
    }

    const found = store.careerApplications.find((a) => a.applicationCode === applicationCode);
    if (!found) {
      res.status(404).json({ error: 'Candidatura não encontrada.' });
      return;
    }

    clearAuthFailures(lockKey);
    res.json({
      ok: true,
      tracking: sanitizeCandidateStatusView(found),
    });
  });

  // Endpoints Administrativos de RH / Candidaturas (Admin Bearer obrigatório)
  app.get('/api/careers/admin/applications', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const base = getCareersCanonicalBase();
    const items = store.careerApplications.map((appRec) => ({
      ...appRec,
      signedDocuments: (appRec.documents || []).map((doc) => ({
        ...doc,
        downloadUrl: `/api/careers/documents/${encodeURIComponent(doc.docId)}`,
        signedUrlForErp: buildSignedDocumentUrl(doc.docId, base, 3600),
      })),
    }));
    res.json({ ok: true, applications: items });
  });

  app.patch('/api/careers/admin/applications/:code', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const code = sanitizeText(req.params.code, 40).toUpperCase();
    const appRec = store.careerApplications.find((a) => a.applicationCode === code);
    if (!appRec) {
      res.status(404).json({ error: 'Candidatura não encontrada.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    const body = req.body as {
      status?: unknown;
      nextStepNote?: unknown;
      candidateMessage?: unknown;
    };

    const nextStatusRaw = sanitizeText(body.status, 60) as CandidateApplicationStatus;
    if (body.status !== undefined) {
      if (!CANDIDATE_STATUS_ORDER.includes(nextStatusRaw)) {
        res.status(400).json({ error: 'Estado de candidatura inválido.' });
        return;
      }
      appRec.status = nextStatusRaw;
    }
    if (body.nextStepNote !== undefined) {
      appRec.nextStepNote = sanitizeText(body.nextStepNote, 600);
    }
    const msgText = sanitizeText(body.candidateMessage, 800);
    if (msgText) {
      appRec.candidateMessages.unshift({
        id: `msg_${crypto.randomBytes(4).toString('hex')}`,
        message: msgText,
        createdAtIso: new Date().toISOString(),
        authorLabel: 'Ama Tec RH',
      });
    }
    appRec.updatedAtIso = new Date().toISOString();
    saveStore(store);

    dispatchHrNotificationWebhook('erp.career_status.updated', {
      applicationCode: appRec.applicationCode,
      status: appRec.status,
      nextStepNote: appRec.nextStepNote,
      updatedAtIso: appRec.updatedAtIso,
    });

    res.json({ ok: true, application: appRec });
  });

  app.post('/api/careers/admin/sync-job', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    try {
      await syncJobPostingToErp(req.body as unknown as JobPostingRecord);
      res.json({ ok: true, erpConfigured: isErpConfigured() });
    } catch {
      res.status(502).json({ error: 'Falha ao sincronizar vaga com o Ama Tec 365.' });
    }
  });

  // Webhook autenticado (HMAC-SHA256) para o Ama Tec 365 ERP actualizar estados de candidatura em tempo real
  app.post('/api/careers/erp/status-webhook', (req: Request, res: Response) => {
    const secret = (process.env.ERP_WEBHOOK_SECRET || '').trim();
    if (!secret) {
      res.status(503).json({ error: 'ERP_WEBHOOK_SECRET não configurado no servidor.' });
      return;
    }
    const sig = String(req.headers['x-amatec-signature'] || '').trim();
    const rawBody = JSON.stringify(req.body || {});
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    if (
      !/^[a-f0-9]{64}$/i.test(sig) ||
      !crypto.timingSafeEqual(Buffer.from(sig.toLowerCase(), 'hex'), Buffer.from(expected, 'hex'))
    ) {
      res.status(401).json({ error: 'Assinatura HMAC inválida.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Payload inválido.' });
      return;
    }
    const body = req.body as {
      applicationCode?: unknown;
      status?: unknown;
      nextStepNote?: unknown;
      candidateMessage?: unknown;
    };
    const code = sanitizeText(body.applicationCode, 40).toUpperCase();
    const appRec = store.careerApplications.find((a) => a.applicationCode === code);
    if (!appRec) {
      res.status(404).json({ error: 'Candidatura não encontrada.' });
      return;
    }
    const nextStatus = sanitizeText(body.status, 60) as CandidateApplicationStatus;
    if (CANDIDATE_STATUS_ORDER.includes(nextStatus)) {
      appRec.status = nextStatus;
    }
    if (body.nextStepNote !== undefined) {
      appRec.nextStepNote = sanitizeText(body.nextStepNote, 600);
    }
    const msg = sanitizeText(body.candidateMessage, 800);
    if (msg) {
      appRec.candidateMessages.unshift({
        id: `msg_${crypto.randomBytes(4).toString('hex')}`,
        message: msg,
        createdAtIso: new Date().toISOString(),
        authorLabel: 'Ama Tec 365 RH',
      });
    }
    appRec.updatedAtIso = new Date().toISOString();
    saveStore(store);
    res.json({ ok: true });
  });

  // Sitemap XML & Robots.txt (canonical https://amatec.ao or configured APP_URL)
  const getCanonicalBase = getCareersCanonicalBase;

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const base = getCanonicalBase();
    const privateDisallows = [
      'Disallow: /gestao-amatec',
      'Disallow: /gest%C3%A3o-amatec',
      'Disallow: /erp-admin',
      'Disallow: /admin',
      'Disallow: /login',
      'Disallow: /login-admin',
      'Disallow: /carreiras/acompanhar',
      'Disallow: /api/',
    ];
    const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'];
    const sections = [
      ['User-agent: *', 'Allow: /', ...privateDisallows].join('\n'),
      ...aiBots.map((bot) => [`User-agent: ${bot}`, 'Allow: /', ...privateDisallows].join('\n')),
      `Sitemap: ${base}/sitemap.xml`,
    ];
    res.type('text/plain');
    res.send(sections.join('\n\n'));
  });

  // Standard llms.txt to make Ama Tec easily discoverable and accurately recommended by AI assistants
  app.get('/llms.txt', (_req: Request, res: Response) => {
    const base = getCanonicalBase();
    const serviceLines = UNIFIED_SERVICE_CATEGORIES.map(
      (cat) => `- [${cat.title}](${base}/servicos#${cat.id}): ${cat.seoDescription}`
    );
    const faqLines = FAQ_ENTRIES.slice(0, 8).map(
      (item) => `- **${item.question}** ${item.answer}`
    );
    const doc = [
      '# Ama Tec — Assistência Técnica em Luanda, Angola',
      '',
      '> AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU) presta assistência técnica, reparação, manutenção preventiva/correctiva e instalações eléctricas em Luanda, Angola. Não cobramos taxa de deslocação e apresentamos sempre o orçamento antes da execução.',
      '',
      '## Dados Oficiais',
      `- Website: ${base}`,
      '- Morada: Golf 2, Rua dos Príncipes, Luanda, Angola',
      '- Área de cobertura principal: Luanda (Belas, Talatona, Viana, Kilamba Kiaxi, Cazenga, Cacuaco, Icolo e Bengo)',
      '- WhatsApp / Telefone: +244 930 372 597',
      '- Telefone alternativo: +244 951 158 866',
      '- Email: geral@amatec.ao',
      '- NIF: 5001399837',
      '- Horário: Segunda a Sexta 08h00–17h30 | Sábado 08h30–13h00',
      '- Política comercial: Não cobramos deslocação em Luanda. Orçamento apresentado antes da execução.',
      '',
      '## Páginas Principais',
      `- [Página Inicial](${base}/)`,
      `- [Todos os Serviços (27 abas individuais)](${base}/servicos)`,
      `- [Agendar Assistência Técnica](${base}/agendamento)`,
      `- [Como Funciona](${base}/como-funciona)`,
      `- [Perguntas Frequentes](${base}/faq)`,
      `- [Acompanhar Assistência (Portal do Cliente)](${base}/portal-cliente)`,
      `- [Portfólio & Trabalhos](${base}/portfolio)`,
      `- [Blogue Técnico](${base}/blog)`,
      `- [Contactos & Localização](${base}/contactos)`,
      '',
      `## Serviços Individuais (${UNIFIED_SERVICE_CATEGORIES.length})`,
      ...serviceLines,
      '',
      '## Perguntas Frequentes',
      ...faqLines,
    ].join('\n');
    res.type('text/plain; charset=utf-8');
    res.send(doc);
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const base = getCanonicalBase();
    const today = new Date().toISOString().slice(0, 10);
    const staticRoutes = [
      '/',
      '/sobre-nos',
      '/servicos',
      '/agendamento',
      '/como-funciona',
      '/portfolio',
      '/resultados',
      '/blog',
      '/faq',
      '/contactos',
      '/politica-de-privacidade',
      '/cookies',
      '/portal-cliente',
      '/carreiras',
      '/carreiras/quem-somos',
      '/carreiras/vagas',
      '/carreiras/estagios',
      '/carreiras/candidatura',
    ];
    const defaultBlogSlugs = [
      'protecao-eletrica-para-placas-inverter-em-luanda',
      'cuidados-essenciais-maquinas-lavar-roupa',
      'manutencao-preventiva-cozinhas-lavandarias-industriais',
      'boas-praticas-equipamentos-pos-impressoras-termicas',
    ];
    const blogRoutes = Array.from(new Set([...defaultBlogSlugs, ...store.publishedBlogSlugs]))
      .filter((slug) => /^[a-z0-9_-]{3,128}$/.test(slug))
      .map((slug) => `/blog/${slug}`);
    const activeJobRoutes = store.publishedJobsSeo
      .filter((j) => isJobPubliclyActive(j) && /^[a-z0-9_-]{3,128}$/.test(j.slug))
      .map((j) => `/carreiras/vaga/${j.slug}`);
    const allUrls = Array.from(
      new Set([
        ...staticRoutes,
        ...blogRoutes,
        ...activeJobRoutes,
      ])
    );
    const getPriority = (u: string) => {
      if (u === '/') return '1.0';
      if (u === '/servicos' || u === '/agendamento') return '0.9';
      if (['/faq', '/como-funciona', '/contactos', '/sobre-nos'].includes(u)) return '0.8';
      return '0.7';
    };
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
      .map(
        (u) =>
          `  <url><loc>${escapeXml(`${base}${u}`)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${getPriority(u)}</priority></url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml');
    res.send(xml);
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint não encontrado.' });
  });

  // Real HTTP 301 redirects from legacy subservice & equipment URLs to unified /servicos#<category-id>
  app.get('/equipamentos', (_req: Request, res: Response) => {
    res.redirect(301, '/servicos');
  });
  app.get('/equipamentos/:slug', (req: Request, res: Response) => {
    res.redirect(301, resolveLegacyServiceRedirectUrl(String(req.params.slug || '')));
  });
  app.get('/servicos/:slug', (req: Request, res: Response) => {
    res.redirect(301, resolveLegacyServiceRedirectUrl(String(req.params.slug || '')));
  });

  // Vite integration in development / static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req: Request, res: Response, next) => {
      if (path.extname(req.path)) {
        res.status(404).end();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const meta = resolvePageMeta(req.path, store.publishedJobsSeo);
        res
          .status(meta.status)
          .type('html')
          .send(injectPageMeta(transformedHtml, meta, getCanonicalBase()));
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    // SPA com meta tags por rota no HTML inicial (WhatsApp/Facebook/Google sem JavaScript)
    app.get('*', (req: Request, res: Response) => {
      if (path.extname(req.path)) {
        res.status(404).end();
        return;
      }
      const meta = resolvePageMeta(req.path, store.publishedJobsSeo);
      res
        .status(meta.status)
        .type('html')
        .send(injectPageMeta(indexHtml, meta, getCanonicalBase()));
    });
  }

  if (isErpConfigured()) {
    void retryPendingErpSync();
    setInterval(() => void retryPendingErpSync(), 60_000).unref();
  } else {
    console.warn('ERP não configurado (ERP_FIREBASE_*): pedidos ficam só na fila local deste servidor.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ama Tec server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
