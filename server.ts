import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, type FunctionDeclaration, type Content } from '@google/genai';
import { EQUIPMENT_CATALOG } from './src/data/catalog.ts';
import { SERVICES_CATALOG } from './src/data/services.ts';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import type {
  PendingServerIntake,
  RequestSource,
  ServerMetricsSnapshot,
} from './src/types/erp.ts';

const PORT = Number(process.env.PORT) || 3000;
// Modelo do assistente IA: configurável sem alterar o código.
const GEMINI_MODEL = (process.env.GEMINI_MODEL || '').trim() || 'gemini-4-hydrogen';
const DATA_FILE = path.resolve(process.cwd(), '.erp_runtime_store.json');
const UPLOADS_DIR = path.resolve(process.cwd(), '.erp_uploads');
const BUILTIN_IMAGES_DIR = path.resolve(process.cwd(), 'src/assets/images');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface StatusMirrorEntry {
  requestCode: string;
  phoneHash6?: string;
  phoneHash9?: string;
  /** @deprecated Legacy field migrated automatically on sync; never written on new updates */
  phoneDigits?: string;
  equipmentName: string;
  serviceMode: 'domicilio' | 'oficina' | 'empresa';
  preferredDate: string;
  preferredPeriod: 'manha' | 'tarde' | 'flexivel';
  proposedDate?: string;
  status: string;
  assignedTechnician?: string;
  linkedWorkOrderCode?: string;
  quoteStatus?: string;
  quoteAmountAoa?: number;
  createdAtIso: string;
  updatedAtIso: string;
}

interface EncryptedBlob {
  iv: string;
  tag: string;
  ciphertext: string;
}

interface PersistedRuntimeStore extends Partial<RuntimeStore> {
  encryptedSensitiveData?: EncryptedBlob;
}

interface RuntimeStore {
  intakeQueue: (PendingServerIntake & { syncedToFirestore?: boolean })[];
  contactMessages: {
    id: string;
    name: string;
    contact: string;
    subject: string;
    message: string;
    createdAtIso: string;
  }[];
  statusMirror: Record<string, StatusMirrorEntry>;
  publishedBlogSlugs: string[];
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

function getPhoneHmacSecret(): string {
  const secret = (process.env.DATA_ENCRYPTION_KEY || process.env.ERP_WEBHOOK_SECRET || '').trim();
  return secret
    ? `amatec-phone-hmac:${secret}`
    : `amatec-phone-hmac:${firebaseConfig.projectId}:${firebaseConfig.firestoreDatabaseId}`;
}

function hashPhoneDigits(digits: string): string {
  return crypto.createHmac('sha256', getPhoneHmacSecret()).update(digits).digest('hex');
}

function safeTimingEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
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

      const encKey = getEncryptionKey();
      if (parsed.encryptedSensitiveData && encKey) {
        const decrypted = decryptSensitiveJson<{
          intakeQueue?: RuntimeStore['intakeQueue'];
          contactMessages?: RuntimeStore['contactMessages'];
        }>(parsed.encryptedSensitiveData, encKey);
        if (decrypted) {
          if (Array.isArray(decrypted.intakeQueue)) intakeQueue = decrypted.intakeQueue;
          if (Array.isArray(decrypted.contactMessages)) contactMessages = decrypted.contactMessages;
        }
      }

      return {
        intakeQueue,
        contactMessages,
        statusMirror: parsed.statusMirror && typeof parsed.statusMirror === 'object' ? parsed.statusMirror : {},
        publishedBlogSlugs: Array.isArray(parsed.publishedBlogSlugs) ? parsed.publishedBlogSlugs : [],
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
    statusMirror: {},
    publishedBlogSlugs: [],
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
            },
            encKey
          ),
          statusMirror: currentStore.statusMirror,
          publishedBlogSlugs: currentStore.publishedBlogSlugs,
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

/** Campos em falta ou inválidos num pedido criado pelo assistente IA. */
function aiMissingFields(args: Record<string, unknown>): string[] {
  const text = (v: unknown) => String(v || '').trim();
  return [
    text(args.fullName).length < 2 && 'nome completo',
    digitsOnly(text(args.phone)).length < 6 && 'telefone',
    !EMAIL_REGEX.test(text(args.email)) && 'email',
    text(args.equipmentName).length < 2 && 'equipamento',
    text(args.problemDescription).length < 5 && 'descrição da avaria',
    !ISO_DATE_REGEX.test(text(args.preferredDate)) && 'data (AAAA-MM-DD)',
  ].filter((x): x is string => Boolean(x));
}
const FIREBASE_UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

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

async function verifyVerifiedUserBearer(
  req: Request,
  res: Response
): Promise<{ localId: string; email?: string } | null> {
  const user = await lookupFirebaseUser(req, res, 'auth-user');
  if (!user) return null;
  return { localId: user.localId, email: user.email };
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
  record: PendingServerIntake;
  deduplicated: boolean;
} {
  const key = sanitizeText(input.idempotencyKey, 128) || crypto.randomUUID();
  const existing = store.intakeQueue.find((r) => r.idempotencyKey === key);
  if (existing) {
    return { record: existing, deduplicated: true };
  }

  const record: PendingServerIntake & { syncedToFirestore?: boolean } = {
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

  const phoneDigitsClean = digitsOnly(record.phone);
  store.intakeQueue.unshift(record);
  store.statusMirror[record.requestCode.toUpperCase()] = {
    requestCode: record.requestCode,
    phoneHash6: phoneDigitsClean.length >= 6 ? hashPhoneDigits(phoneDigitsClean.slice(-6)) : undefined,
    phoneHash9: phoneDigitsClean.length >= 6 ? hashPhoneDigits(phoneDigitsClean.slice(-9)) : undefined,
    equipmentName: record.equipmentName,
    serviceMode: record.serviceMode,
    preferredDate: record.preferredDate,
    preferredPeriod: record.preferredPeriod,
    status: record.status,
    createdAtIso: record.createdAtIso,
    updatedAtIso: record.createdAtIso,
  };
  store.metrics.bookingSubmits += 1;
  store.metrics.recentSources[record.source] = (store.metrics.recentSources[record.source] || 0) + 1;
  saveStore(store);
  dispatchErpWebhook('erp.request.created', record);

  return { record, deduplicated: false };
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

function executeCatalogSearch(queryText: string) {
  const q = queryText.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const matchedEquipments = EQUIPMENT_CATALOG.filter((item) => {
    const hay = `${item.name} ${item.categoryLabel} ${item.shortDescription} ${item.coveredTypes.join(' ')}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return hay.includes(q) || q.split(/\s+/).some((w) => w.length > 2 && hay.includes(w));
  }).slice(0, 5);

  const matchedServices = SERVICES_CATALOG.filter((s) => {
    const hay = `${s.title} ${s.intro} ${s.coveredEquipments.join(' ')}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return hay.includes(q) || q.split(/\s+/).some((w) => w.length > 2 && hay.includes(w));
  }).slice(0, 3);

  return {
    equipments: matchedEquipments.map((e) => ({
      slug: e.slug,
      name: e.name,
      category: e.categoryLabel,
      url: `/equipamentos/${e.slug}`,
      commonProblems: e.commonProblems,
      note: 'A reparação depende sempre de avaliação técnica prévia.',
    })),
    services: matchedServices.map((s) => ({
      slug: s.slug,
      title: s.title,
      url: `/servicos/${s.slug}`,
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

  // Block direct HTTP access to dotfiles, logs, runtime stores, and Firestore rule/config specs
  app.use((req, res, next) => {
    const reqPath = (req.path || '/').toLowerCase();
    if (
      reqPath.includes('/.') ||
      reqPath.startsWith('/.') ||
      reqPath.endsWith('.log') ||
      reqPath.startsWith('/firestore.rules') ||
      reqPath.startsWith('/draft_firestore.rules') ||
      reqPath === '/firebase-blueprint.json' ||
      reqPath === '/security_spec.md' ||
      reqPath === '/walkthrough.md' ||
      reqPath.startsWith('/scripts/')
    ) {
      res.status(404).send('Not found');
      return;
    }
    next();
  });

  // Global Security Headers applied before ALL routes (including uploads and admin APIs)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    const scriptSrc = isProd
      ? "script-src 'self' https://apis.google.com https://www.gstatic.com https://maps.googleapis.com https://accounts.google.com"
      : "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://maps.googleapis.com https://accounts.google.com";
    const connectSrc = isProd
      ? "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://maps.googleapis.com"
      : "connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://maps.googleapis.com";
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        connectSrc,
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://www.youtube.com https://www.youtube-nocookie.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'self'",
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
      fs.writeFileSync(targetPath, buffer);

      res.status(201).json({
        ok: true,
        url: `/uploads/${safeFilename}`,
        filename: safeFilename,
        size: buffer.length,
      });
    } catch {
      res.status(500).json({ error: 'Falha ao guardar imagem no servidor.' });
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

      res.json({ ok: true, uploaded: uploadedFiles, builtIn: builtInFiles });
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
    if (!fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Imagem não encontrada.' });
      return;
    }
    fs.unlinkSync(targetPath);
    res.json({ ok: true });
  });

  // Admin status mirror sync (keeps guest tracking up to date with Firestore changes without storing raw phone PII)
  app.post('/api/admin/status-sync', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Payload inválido.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const requestCode = sanitizeText(body.requestCode, 40).toUpperCase();
    if (!requestCode || !/^[A-Z0-9-]{4,40}$/.test(requestCode)) {
      res.status(400).json({ error: 'Código do pedido inválido ou em falta.' });
      return;
    }
    const prev = store.statusMirror[requestCode];
    const suppliedDigits = sanitizeText(body.phone, 32) ? digitsOnly(String(body.phone)) : '';
    const phoneHash6 =
      suppliedDigits.length >= 6
        ? hashPhoneDigits(suppliedDigits.slice(-6))
        : prev?.phoneHash6 || (prev?.phoneDigits && prev.phoneDigits.length >= 6 ? hashPhoneDigits(prev.phoneDigits.slice(-6)) : undefined);
    const phoneHash9 =
      suppliedDigits.length >= 6
        ? hashPhoneDigits(suppliedDigits.slice(-9))
        : prev?.phoneHash9 || (prev?.phoneDigits && prev.phoneDigits.length >= 6 ? hashPhoneDigits(prev.phoneDigits.slice(-9)) : undefined);

    store.statusMirror[requestCode] = {
      requestCode,
      phoneHash6,
      phoneHash9,
      equipmentName: sanitizeText(body.equipmentName, 140) || prev?.equipmentName || 'Equipamento Electrónico',
      serviceMode:
        body.serviceMode === 'domicilio' || body.serviceMode === 'empresa' || body.serviceMode === 'oficina'
          ? body.serviceMode
          : (prev?.serviceMode || 'oficina'),
      preferredDate: sanitizeText(body.preferredDate, 32) || prev?.preferredDate || '',
      preferredPeriod:
        body.preferredPeriod === 'manha' || body.preferredPeriod === 'tarde' || body.preferredPeriod === 'flexivel'
          ? body.preferredPeriod
          : (prev?.preferredPeriod || 'flexivel'),
      proposedDate: sanitizeText(body.proposedDate, 32) || prev?.proposedDate,
      status: sanitizeText(body.status, 60) || prev?.status || 'Pendente de confirmação',
      assignedTechnician: sanitizeText(body.assignedTechnician, 120) || prev?.assignedTechnician,
      linkedWorkOrderCode: sanitizeText(body.linkedWorkOrderCode, 40) || prev?.linkedWorkOrderCode,
      quoteStatus: sanitizeText(body.quoteStatus, 40) || prev?.quoteStatus,
      quoteAmountAoa: typeof body.quoteAmountAoa === 'number' && Number.isFinite(body.quoteAmountAoa) && body.quoteAmountAoa >= 0 ? body.quoteAmountAoa : prev?.quoteAmountAoa,
      createdAtIso: prev?.createdAtIso || new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin dynamic sitemap sync for published blog articles
  app.post('/api/admin/seo-sync', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Payload inválido.' });
      return;
    }
    const body = req.body as { blogSlugs?: unknown };
    const slugs = Array.isArray(body.blogSlugs)
      ? body.blogSlugs
          .map((s) => sanitizeText(s, 128).toLowerCase())
          .filter((s) => /^[a-z0-9_-]{3,128}$/.test(s))
          .slice(0, 200)
      : [];
    store.publishedBlogSlugs = Array.from(new Set(slugs));
    saveStore(store);
    res.json({ ok: true, count: store.publishedBlogSlugs.length });
  });

  // Health
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'amatec-erp-gateway', timestamp: new Date().toISOString() });
  });

  // Submit ERP request from Website form
  app.post('/api/erp/requests', (req: Request, res: Response) => {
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

    res.status(result.deduplicated ? 200 : 201).json({
      ok: true,
      deduplicated: result.deduplicated,
      requestCode: result.record.requestCode,
      status: result.record.status,
    });
  });

  // Mark request as synced when authenticated verified client already wrote directly to Firestore
  app.post('/api/erp/requests/confirm-client-sync', async (req: Request, res: Response) => {
    const verifiedUser = await verifyVerifiedUserBearer(req, res);
    if (!verifiedUser) return;
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Payload inválido.' });
      return;
    }
    const body = req.body as { idempotencyKey?: string; requestCode?: string };
    const key = sanitizeText(body.idempotencyKey, 128);
    const code = sanitizeText(body.requestCode, 40).toUpperCase();
    if (!key || !code) {
      res.status(400).json({ error: 'Chave ou código em falta.' });
      return;
    }
    const target = store.intakeQueue.find(
      (r) => r.idempotencyKey === key && r.requestCode.toUpperCase() === code
    );
    if (!target) {
      res.status(404).json({ error: 'Registo não encontrado.' });
      return;
    }
    if (
      verifiedUser.email &&
      target.email &&
      target.email.toLowerCase() !== verifiedUser.email.toLowerCase()
    ) {
      res.status(403).json({ error: 'Não autorizado a confirmar este registo.' });
      return;
    }
    target.syncedToFirestore = true;
    saveStore(store);
    res.json({ ok: true });
  });

  // Guest status lookup by unique requestCode + phone (without exposing private PII)
  app.post('/api/erp/track', (req: Request, res: Response) => {
    setNoStoreHeaders(res);
    const ip = req.ip || 'unknown';
    const trackLockKey = `track-fail:${ip}`;
    const lockSec = isAuthLockedOut(trackLockKey);
    if (lockSec > 0) {
      res.setHeader('Retry-After', String(lockSec));
      res.status(429).json({ error: 'Demasiadas tentativas sem sucesso. Aguarde alguns minutos.' });
      return;
    }
    if (!checkRateLimit(`track:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Demasiadas consultas. Aguarde um minuto.' });
      return;
    }
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Consulta inválida.' });
      return;
    }
    const body = req.body as { requestCode?: string; phone?: string };
    const code = sanitizeText(body.requestCode, 40).toUpperCase();
    const phoneInputDigits = digitsOnly(sanitizeText(body.phone, 32));
    if (!code || !/^[A-Z0-9-]{4,40}$/.test(code) || phoneInputDigits.length < 6) {
      res.status(400).json({ error: 'Indique o código do pedido e pelo menos 6 dígitos do telefone.' });
      return;
    }

    const inputHash6 = hashPhoneDigits(phoneInputDigits.slice(-6));
    const inputHash9 = hashPhoneDigits(phoneInputDigits.slice(-9));

    const mirror = store.statusMirror[code];
    const fallbackIntake = !mirror
      ? store.intakeQueue.find((r) => r.requestCode.toUpperCase() === code)
      : undefined;

    if (!mirror && !fallbackIntake) {
      recordAuthFailure(trackLockKey, 6, 3 * 60_000);
      res.status(404).json({ error: 'Pedido não encontrado. Confirme o código AT-XXXX.' });
      return;
    }

    let matches = false;
    if (mirror) {
      if (mirror.phoneHash6 && safeTimingEqualHex(mirror.phoneHash6, inputHash6)) {
        matches = true;
      } else if (mirror.phoneHash9 && safeTimingEqualHex(mirror.phoneHash9, inputHash9)) {
        matches = true;
      } else if (mirror.phoneDigits) {
        const storedDigits = mirror.phoneDigits;
        const storedHash6 = storedDigits.length >= 6 ? hashPhoneDigits(storedDigits.slice(-6)) : '';
        const storedHash9 = storedDigits.length >= 6 ? hashPhoneDigits(storedDigits.slice(-9)) : '';
        matches =
          safeTimingEqualHex(storedHash6, inputHash6) ||
          safeTimingEqualHex(storedHash9, inputHash9);
      }
    } else if (fallbackIntake) {
      const storedDigits = digitsOnly(fallbackIntake.phone);
      const storedHash6 = storedDigits.length >= 6 ? hashPhoneDigits(storedDigits.slice(-6)) : '';
      const storedHash9 = storedDigits.length >= 6 ? hashPhoneDigits(storedDigits.slice(-9)) : '';
      matches =
        safeTimingEqualHex(storedHash6, inputHash6) ||
        safeTimingEqualHex(storedHash9, inputHash9);
    }

    if (!matches) {
      recordAuthFailure(trackLockKey, 6, 3 * 60_000);
      res.status(404).json({ error: 'Código e telefone não correspondem a um pedido registado.' });
      return;
    }

    clearAuthFailures(trackLockKey);

    if (mirror) {
      res.json({
        ok: true,
        tracking: {
          requestCode: mirror.requestCode,
          equipmentName: mirror.equipmentName,
          serviceMode: mirror.serviceMode,
          preferredDate: mirror.preferredDate,
          preferredPeriod: mirror.preferredPeriod,
          proposedDate: mirror.proposedDate,
          status: mirror.status,
          assignedTechnician: mirror.assignedTechnician,
          linkedWorkOrderCode: mirror.linkedWorkOrderCode,
          quoteStatus: mirror.quoteStatus,
          quoteAmountAoa: mirror.quoteAmountAoa,
          updatedAtIso: mirror.updatedAtIso,
        },
      });
      return;
    }

    res.json({
      ok: true,
      tracking: {
        requestCode: fallbackIntake!.requestCode,
        equipmentName: fallbackIntake!.equipmentName,
        serviceMode: fallbackIntake!.serviceMode,
        preferredDate: fallbackIntake!.preferredDate,
        preferredPeriod: fallbackIntake!.preferredPeriod,
        status: fallbackIntake!.status,
        updatedAtIso: fallbackIntake!.createdAtIso,
      },
    });
  });

  // Get server intake queue (for Admin ERP synchronization into Firestore)
  app.get('/api/erp/intake', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const pending = store.intakeQueue.filter((item) => !item.syncedToFirestore);
    res.json({ ok: true, pending, totalQueue: store.intakeQueue.length });
  });

  app.post('/api/erp/intake/:id/mark-synced', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const id = sanitizeText(req.params.id, 64);
    if (!/^req_[a-z0-9]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificador inválido.' });
      return;
    }
    const target = store.intakeQueue.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Registo não encontrado.' });
      return;
    }
    target.syncedToFirestore = true;
    saveStore(store);
    res.json({ ok: true });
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

  app.post('/api/contact', (req: Request, res: Response) => {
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

      const systemInstruction = `És o Assistente Técnico e Comercial IA oficial da AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU), localizada em Golf 2, Rua dos Príncipes, Luanda, Angola (WhatsApp +244 930 372 597, email geral@amatec.ao, desde 2019, NIF 5001399837).
Responde sempre em Português de Angola claro, educado, técnico e objectivo.
As tuas 3 funções principais são:
1. Analisar o problema relatado pelo visitante, pesquisar o equipamento/serviço no catálogo oficial usando 'searchEquipmentCatalog' e orientar sobre segurança eléctrica e se o atendimento é ao domicílio, oficina ou empresa.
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
            for (const eq of searchRes.equipments.slice(0, 2)) {
              suggestedLinks.push({ label: eq.name, url: eq.url });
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
            } else if (aiMissingFields(args).length > 0) {
              toolParts.push({
                functionResponse: {
                  id: call.id,
                  name: 'elevateRequestToErp',
                  response: {
                    ok: false,
                    error: `Peça ao cliente para confirmar: ${aiMissingFields(args).join(', ')}.`,
                  },
                },
              });
            } else {
              const intake = registerErpIntake({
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
              createdRequests.push(intake.record);
              suggestedLinks.push({ label: 'Portal do Cliente', url: '/portal-cliente' });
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

  // Sitemap XML & Robots.txt (canonical https://amatec.ao or configured APP_URL)
  const getCanonicalBase = () => {
    const raw = (process.env.APP_URL || '').trim();
    if (raw && isSafeExternalHttpsUrl(raw) && !raw.includes('MY_APP_URL')) {
      return raw.replace(/\/$/, '');
    }
    return 'https://amatec.ao';
  };

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const base = getCanonicalBase();
    res.type('text/plain');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /erp-admin',
        'Disallow: /admin',
        'Disallow: /login-admin',
        'Disallow: /api/',
        `Sitemap: ${base}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const base = getCanonicalBase();
    const staticRoutes = [
      '/',
      '/sobre-nos',
      '/servicos',
      '/equipamentos',
      '/agendamento',
      '/como-funciona',
      '/portfolio',
      '/resultados',
      '/blog',
      '/contactos',
      '/politica-de-privacidade',
    ];
    const blogRoutes = store.publishedBlogSlugs
      .filter((slug) => /^[a-z0-9_-]{3,128}$/.test(slug))
      .map((slug) => `/blog/${slug}`);
    const allUrls = Array.from(
      new Set([
        ...staticRoutes,
        ...EQUIPMENT_CATALOG.map((e) => `/equipamentos/${e.slug}`),
        ...SERVICES_CATALOG.map((s) => `/servicos/${s.slug}`),
        ...blogRoutes,
      ])
    );
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
      .map((u) => `  <url><loc>${escapeXml(`${base}${u}`)}</loc><changefreq>weekly</changefreq></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml');
    res.send(xml);
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint não encontrado.' });
  });

  // Vite integration in development / static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ama Tec server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
