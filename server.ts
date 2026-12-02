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

const PORT = 3000;
const DATA_FILE = path.resolve(process.cwd(), '.erp_runtime_store.json');
const UPLOADS_DIR = path.resolve(process.cwd(), '.erp_uploads');
const BUILTIN_IMAGES_DIR = path.resolve(process.cwd(), 'src/assets/images');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface StatusMirrorEntry {
  requestCode: string;
  phoneDigits: string;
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

function loadStore(): RuntimeStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<RuntimeStore>;
      return {
        intakeQueue: Array.isArray(parsed.intakeQueue) ? parsed.intakeQueue : [],
        contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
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
  } catch (err) {
    console.warn('Falha ao ler store local:', err);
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

function saveStore(store: RuntimeStore): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Falha ao gravar store local:', err);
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

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

async function verifyAdminBearer(req: Request, res: Response): Promise<boolean> {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return false;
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
      res.status(401).json({ error: 'Sessão administrativa inválida ou expirada.' });
      return false;
    }
    const lookupData = (await lookupRes.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const fbUser = lookupData.users?.[0];
    if (!fbUser || !fbUser.localId || !fbUser.emailVerified) {
      res.status(403).json({ error: 'Conta não verificada.' });
      return false;
    }

    if (fbUser.email?.toLowerCase() === 'amatec.electronica@gmail.com') {
      return true;
    }

    const adminCheckRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/admins/${fbUser.localId}`,
      {
        headers: { Authorization: `Bearer ${idToken}` },
      }
    );
    if (adminCheckRes.ok) {
      return true;
    }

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

  store.intakeQueue.unshift(record);
  store.statusMirror[record.requestCode.toUpperCase()] = {
    requestCode: record.requestCode,
    phoneDigits: digitsOnly(record.phone),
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

  // Admin Image Upload Route (up to 8MB JSON wrapper for 5MB images, strictly authenticated)
  app.post('/api/admin/upload-image', express.json({ limit: '8mb' }), async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    try {
      const body = req.body as {
        filename?: string;
        mimeType?: string;
        dataBase64?: string;
      };
      const mimeType = String(body.mimeType || '').toLowerCase().trim();
      const allowedMimes: Record<string, string> = {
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

      let rawBase64 = String(body.dataBase64 || '').trim();
      const commaIdx = rawBase64.indexOf(',');
      if (commaIdx !== -1 && rawBase64.startsWith('data:')) {
        rawBase64 = rawBase64.slice(commaIdx + 1);
      }
      if (!rawBase64) {
        res.status(400).json({ error: 'Conteúdo da imagem ausente.' });
        return;
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'A imagem deve ter no máximo 5 MB.' });
        return;
      }

      const baseSlug = sanitizeText(body.filename || 'imagem', 40)
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/^-|-$/g, '') || 'imagem';

      const safeFilename = `${baseSlug}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
      const targetPath = path.join(UPLOADS_DIR, safeFilename);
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

  // Public Client Photo Attachment Upload (rate-limited, strict image MIME, max 5MB)
  app.post('/api/erp/upload-attachment', express.json({ limit: '8mb' }), (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`upload:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Limite temporário de envio de imagens atingido. Aguarde um minuto.' });
      return;
    }
    try {
      const body = req.body as {
        filename?: string;
        mimeType?: string;
        dataBase64?: string;
      };
      const mimeType = String(body.mimeType || '').toLowerCase().trim();
      const allowedMimes: Record<string, string> = {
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

      let rawBase64 = String(body.dataBase64 || '').trim();
      const commaIdx = rawBase64.indexOf(',');
      if (commaIdx !== -1 && rawBase64.startsWith('data:')) {
        rawBase64 = rawBase64.slice(commaIdx + 1);
      }
      if (!rawBase64) {
        res.status(400).json({ error: 'Conteúdo da imagem ausente.' });
        return;
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Cada fotografia deve ter no máximo 5 MB.' });
        return;
      }

      const baseSlug = sanitizeText(body.filename || 'avaria', 32)
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/^-|-$/g, '') || 'avaria';

      const safeFilename = `client_${baseSlug}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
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
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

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
                mtimeMs: stat.mtimeMs,
              };
            })
            .sort((a, b) => b.mtimeMs - a.mtimeMs)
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

  // Admin status mirror sync (keeps guest tracking up to date with Firestore changes without PII)
  app.post('/api/admin/status-sync', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
    const body = req.body as Record<string, unknown>;
    const requestCode = sanitizeText(body.requestCode, 40).toUpperCase();
    if (!requestCode) {
      res.status(400).json({ error: 'Código do pedido em falta.' });
      return;
    }
    const prev = store.statusMirror[requestCode];
    const phoneDigits = sanitizeText(body.phone, 32) ? digitsOnly(String(body.phone)) : (prev?.phoneDigits || '');
    store.statusMirror[requestCode] = {
      requestCode,
      phoneDigits,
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
      quoteAmountAoa: typeof body.quoteAmountAoa === 'number' && body.quoteAmountAoa >= 0 ? body.quoteAmountAoa : prev?.quoteAmountAoa,
      createdAtIso: prev?.createdAtIso || new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin dynamic sitemap sync for published blog articles
  app.post('/api/admin/seo-sync', async (req: Request, res: Response) => {
    if (!(await verifyAdminBearer(req, res))) return;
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

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    next();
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

    const body = req.body as Record<string, unknown>;
    if (body.honeypot && String(body.honeypot).trim().length > 0) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }

    const fullName = sanitizeText(body.fullName, 120);
    const phone = sanitizeText(body.phone, 32);
    const email = sanitizeText(body.email, 200);
    const equipmentName = sanitizeText(body.equipmentName, 140);
    const problemDescription = sanitizeText(body.problemDescription, 2000);
    const preferredDate = sanitizeText(body.preferredDate, 32);
    const consentAccepted = body.consentAccepted === true;

    if (fullName.length < 2 || phone.length < 6 || !email.includes('@') || equipmentName.length < 2 || problemDescription.length < 5 || !preferredDate || !consentAccepted) {
      res.status(400).json({
        error: 'Preencha todos os campos obrigatórios e aceite a Política de Privacidade.',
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
      clientType: body.clientType === 'empresa' ? 'empresa' : 'particular',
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
      serviceMode: (body.serviceMode as 'domicilio' | 'oficina' | 'empresa') || 'oficina',
      province: sanitizeText(body.province, 80),
      municipality: sanitizeText(body.municipality, 80),
      neighborhood: sanitizeText(body.neighborhood, 100),
      address: sanitizeText(body.address, 300),
      preferredDate,
      preferredPeriod: (body.preferredPeriod as 'manha' | 'tarde' | 'flexivel') || 'flexivel',
      notes: sanitizeText(body.notes, 1000),
      consentAccepted,
    });

    res.status(result.deduplicated ? 200 : 201).json({
      ok: true,
      deduplicated: result.deduplicated,
      requestCode: result.record.requestCode,
      status: result.record.status,
      record: result.record,
    });
  });

  // Mark request as synced when authenticated client already wrote directly to Firestore
  app.post('/api/erp/requests/confirm-client-sync', (req: Request, res: Response) => {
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
    target.syncedToFirestore = true;
    saveStore(store);
    res.json({ ok: true });
  });

  // Guest status lookup by unique requestCode + phone (without exposing private PII)
  app.post('/api/erp/track', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`track:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Demasiadas consultas. Aguarde um minuto.' });
      return;
    }
    const body = req.body as { requestCode?: string; phone?: string };
    const code = sanitizeText(body.requestCode, 40).toUpperCase();
    const phoneInputDigits = digitsOnly(sanitizeText(body.phone, 32));
    if (!code || phoneInputDigits.length < 6) {
      res.status(400).json({ error: 'Indique o código do pedido e pelo menos 6 dígitos do telefone.' });
      return;
    }

    const mirror = store.statusMirror[code];
    const fallbackIntake = !mirror
      ? store.intakeQueue.find((r) => r.requestCode.toUpperCase() === code)
      : undefined;

    const storedDigits = mirror?.phoneDigits || (fallbackIntake ? digitsOnly(fallbackIntake.phone) : '');
    if (!storedDigits) {
      res.status(404).json({ error: 'Pedido não encontrado. Confirme o código AT-XXXX.' });
      return;
    }

    const inputSuffix = phoneInputDigits.slice(-9);
    const storedSuffix = storedDigits.slice(-9);
    const matches =
      storedDigits === phoneInputDigits ||
      storedSuffix.endsWith(phoneInputDigits.slice(-6)) ||
      inputSuffix.endsWith(storedDigits.slice(-6));

    if (!matches) {
      res.status(404).json({ error: 'Código e telefone não correspondem a um pedido registado.' });
      return;
    }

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
    const target = store.intakeQueue.find((r) => r.id === req.params.id);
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
    const before = store.contactMessages.length;
    store.contactMessages = store.contactMessages.filter((m) => m.id !== req.params.id);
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
    const body = req.body as Record<string, unknown>;
    if (body.honeypot && String(body.honeypot).trim().length > 0) {
      res.status(400).json({ error: 'Envio bloqueado.' });
      return;
    }
    const name = sanitizeText(body.name, 120);
    const contact = sanitizeText(body.contact, 120);
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 2000);
    const consent = body.consent === true;

    if (name.length < 2 || contact.length < 5 || message.length < 5 || !consent) {
      res.status(400).json({ error: 'Complete todos os campos e aceite o consentimento de dados.' });
      return;
    }

    const msgId = `MSG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const msgRecord = {
      id: msgId,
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
    const body = req.body as Record<string, unknown>;
    const event = sanitizeText(body.event, 40);
    const pathUrl = sanitizeText(body.path, 160);
    const equipmentSlug = sanitizeText(body.equipmentSlug, 100);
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

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'O serviço de inteligência artificial não está configurado no servidor (GEMINI_API_KEY em falta).',
      });
      return;
    }

    try {
      const body = req.body as {
        messages?: { role: 'user' | 'model'; text: string }[];
        currentPath?: string;
      };
      const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
      if (messages.length === 0) {
        res.status(400).json({ error: 'Mensagem vazia.' });
        return;
      }

      const systemInstruction = `És o Assistente Técnico e Comercial IA oficial da AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU), localizada em Golf 2, Rua dos Príncipes, Luanda, Angola (WhatsApp +244 930 372 597, email geral@amatec.ao, desde 2019, NIF 5001399837).
Responde sempre em Português de Angola claro, educado, técnico e objectivo.
As tuas 3 funções principais são:
1. Analisar o problema relatado pelo visitante, pesquisar o equipamento/serviço no catálogo oficial usando 'searchEquipmentCatalog' e orientar sobre segurança eléctrica e se o atendimento é ao domicílio, oficina ou empresa.
2. Nunca afirmar que todos os modelos/marcas têm reparação garantida: explicar sempre que a disponibilidade depende da avaliação técnica e que o orçamento é apresentado antes da execução.
3. Recolher de forma natural os dados do cliente quando este quiser agendar ou pedir assistência (nome completo, telefone/WhatsApp, email, particular ou empresa, equipamento, descrição da avaria, modalidade domicilio/oficina/empresa, município/bairro em Luanda, data YYYY-MM-DD, período manha/tarde/flexivel e confirmação expressa de consentimento dos dados) e elevar o pedido directamente para o ERP usando 'elevateRequestToErp'.
Página actual do visitante: ${sanitizeText(body.currentPath, 120) || '/'}`;

      const contents: Content[] = messages.map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: sanitizeText(m.text, 2000) }],
      }));

      const tools = [{ functionDeclarations: [searchCatalogTool, elevateRequestToErpTool] }];

      let response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
                preferredDate: String(args.preferredDate || new Date().toISOString().slice(0, 10)),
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
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            tools,
          },
        });
      }

      res.json({
        ok: true,
        reply: response.text || 'Como posso ajudar com o seu equipamento hoje?',
        createdRequest: createdRequests[0] || null,
        suggestedLinks,
      });
    } catch (err) {
      console.error('Erro no Agente IA Ama Tec:', err);
      res.status(500).json({
        error:
          err instanceof Error
            ? `Não foi possível processar a análise IA neste momento (${err.message}).`
            : 'Erro ao comunicar com o assistente técnico IA.',
      });
    }
  });

  // Sitemap XML & Robots.txt (canonical https://amatec.ao or configured APP_URL)
  const getCanonicalBase = () => {
    const raw = (process.env.APP_URL || '').trim();
    if (raw && raw.startsWith('http') && !raw.includes('MY_APP_URL')) {
      return raw.replace(/\/$/, '');
    }
    return 'https://amatec.ao';
  };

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
      '/portal-cliente',
    ];
    const blogRoutes = store.publishedBlogSlugs.map((slug) => `/blog/${slug}`);
    const allUrls = Array.from(
      new Set([
        ...staticRoutes,
        ...EQUIPMENT_CATALOG.map((e) => `/equipamentos/${e.slug}`),
        ...SERVICES_CATALOG.map((s) => `/servicos/${s.slug}`),
        ...blogRoutes,
      ])
    );
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
      .map((u) => `  <url><loc>${base}${u}</loc><changefreq>weekly</changefreq></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml');
    res.send(xml);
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
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ama Tec server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
