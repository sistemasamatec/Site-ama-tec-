import crypto from 'crypto';
import type { CareerApplicationRecord, PublicCandidateStatusView } from '../src/types/erp.ts';

export type SupportedCareerDocFormat = 'pdf' | 'docx' | 'jpg' | 'png';

/**
 * Valida a assinatura binária real (magic bytes) de documentos enviados pelos candidatos.
 * Não confia na extensão nem no Content-Type enviado pelo cliente.
 */
export function detectCareerDocumentSignature(
  buf: Buffer,
  declaredMime: string
): SupportedCareerDocFormat | null {
  const mime = declaredMime.toLowerCase().trim();
  if (buf.length < 8) return null;

  // PDF: "%PDF-" (25 50 44 46 2D)
  if (
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) {
    if (mime === 'application/pdf' || mime === 'application/x-pdf' || mime === '') {
      return 'pdf';
    }
    return null;
  }

  // DOCX (ZIP OOXML): PK\x03\x04 + presença de "word/"
  if (
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    buf[2] === 0x03 &&
    buf[3] === 0x04 &&
    buf.includes(Buffer.from('word/'))
  ) {
    if (
      mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mime === 'application/zip' ||
      mime === ''
    ) {
      return 'docx';
    }
    return null;
  }

  // JPG (FF D8 FF)
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    if (mime === 'image/jpeg' || mime === 'image/jpg') {
      return 'jpg';
    }
    return null;
  }

  // PNG (89 50 4E 47 0D 0A 1A 0A)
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
    if (mime === 'image/png') {
      return 'png';
    }
    return null;
  }

  return null;
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return (
    (process.env.DATA_ENCRYPTION_KEY || '').trim() ||
    (process.env.ERP_WEBHOOK_SECRET || '').trim() ||
    (process.env.TURNSTILE_SECRET || '').trim() ||
    EPHEMERAL_FALLBACK_SECRET
  );
}

export function createSignedDocumentToken(docId: string, expUnixSec: number): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(`careers-doc:${docId}:${expUnixSec}`)
    .digest('hex');
}

export function verifySignedDocumentToken(
  docId: string,
  expUnixSec: number,
  tokenHex: string
): boolean {
  if (!Number.isFinite(expUnixSec) || expUnixSec < Math.floor(Date.now() / 1000)) {
    return false;
  }
  if (!/^[a-f0-9]{64}$/i.test(tokenHex)) {
    return false;
  }
  const expected = createSignedDocumentToken(docId, expUnixSec);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(tokenHex.toLowerCase(), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildSignedDocumentUrl(
  docId: string,
  canonicalBase: string,
  ttlSeconds = 3600
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const token = createSignedDocumentToken(docId, exp);
  const base = canonicalBase.replace(/\/$/, '');
  return `${base}/api/careers/documents/${encodeURIComponent(docId)}?exp=${exp}&token=${token}`;
}

export function generateApplicationCode(year = new Date().getFullYear()): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AT-CAND-${year}-${rand}`;
}

export function generateCandidateOtp(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function hashCandidateOtp(otp: string, salt: string): string {
  return crypto
    .createHash('sha256')
    .update(`amatec-otp:${salt}:${otp.trim()}`)
    .digest('hex');
}

export function verifyCandidateOtp(otp: string, salt: string, expectedHash: string): boolean {
  if (!/^\d{6}$/.test(otp.trim()) || !/^[a-f0-9]{64}$/i.test(expectedHash)) {
    return false;
  }
  const candidateHash = hashCandidateOtp(otp, salt);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(expectedHash.toLowerCase(), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function maskEmailForDisplay(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function maskPhoneForDisplay(phone: string): string {
  const d = normalizePhoneDigits(phone);
  if (d.length < 4) return '***';
  return `***${d.slice(-4)}`;
}

/**
 * Deteta candidatura duplicada recente para a mesma vaga (ou espontânea na mesma área)
 * dentro de 7 dias pelo mesmo email ou telefone.
 */
export function findDuplicateCareerApplication(
  existingList: CareerApplicationRecord[],
  input: {
    email: string;
    phone: string;
    applicationKind: string;
    jobSlug?: string;
    interestArea: string;
  },
  windowMs = 7 * 24 * 60 * 60 * 1000
): CareerApplicationRecord | null {
  const normEmail = input.email.trim().toLowerCase();
  const normPhone = normalizePhoneDigits(input.phone);
  const cutoffMs = Date.now() - windowMs;

  return (
    existingList.find((item) => {
      const createdMs = Date.parse(item.createdAtIso);
      if (Number.isFinite(createdMs) && createdMs < cutoffMs) {
        return false;
      }
      const sameIdentity =
        (normEmail && item.email.trim().toLowerCase() === normEmail) ||
        (normPhone.length >= 6 && normalizePhoneDigits(item.phone) === normPhone);
      if (!sameIdentity) return false;

      if (input.jobSlug && item.jobSlug) {
        return item.jobSlug === input.jobSlug;
      }
      if (!input.jobSlug && !item.jobSlug) {
        return (
          item.applicationKind === input.applicationKind &&
          item.interestArea.toLowerCase() === input.interestArea.toLowerCase()
        );
      }
      return false;
    }) || null
  );
}

/**
 * Projecção pública segura para o portal de acompanhamento do candidato.
 * Nunca expõe notas internas de RH, documentos brutos, dados de terceiros nem métricas privadas.
 */
export function sanitizeCandidateStatusView(
  app: CareerApplicationRecord
): PublicCandidateStatusView {
  return {
    applicationCode: app.applicationCode,
    applicationKind: app.applicationKind,
    jobTitle:
      app.jobTitle ||
      (app.applicationKind === 'estagio-curricular'
        ? 'Candidatura a Estágio Curricular'
        : app.applicationKind === 'estagio-profissional'
          ? 'Candidatura a Estágio Profissional'
          : 'Candidatura Espontânea'),
    interestArea: app.interestArea,
    submittedAtIso: app.createdAtIso,
    updatedAtIso: app.updatedAtIso,
    status: app.status,
    nextStepNote: app.nextStepNote,
    candidateMessages: Array.isArray(app.candidateMessages) ? app.candidateMessages : [],
  };
}
