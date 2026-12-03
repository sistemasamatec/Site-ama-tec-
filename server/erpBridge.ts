import crypto from 'crypto';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { PendingServerIntake } from '../src/types/erp.ts';

/**
 * Ponte site → Ama Tec 365 (ERP).
 * Grava cada pedido do site na colecção `bookings` do Firestore do ERP, com
 * status inicial "pendente". O ERP é a fonte oficial dos dados: o site não
 * mantém base de dados paralela de pedidos, clientes ou OS.
 *
 * Variáveis (apenas no servidor / Secrets do host):
 *   ERP_FIREBASE_PROJECT_ID, ERP_FIREBASE_CLIENT_EMAIL,
 *   ERP_FIREBASE_PRIVATE_KEY_B64 (chave PEM em Base64) ou ERP_FIREBASE_PRIVATE_KEY,
 *   ERP_FIRESTORE_DATABASE_ID, ERP_BOOKINGS_COLLECTION (por defeito "bookings").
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
