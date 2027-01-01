import crypto from 'node:crypto';

// Imagens do painel admin no Cloudinary. Sem as três variáveis, o servidor continua a usar o disco.
const FOLDER = 'amatec/cms';

function config() {
  const cloud = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const key = (process.env.CLOUDINARY_API_KEY || '').trim();
  const secret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  return cloud && key && secret ? { cloud, key, secret } : null;
}

export function isCloudinaryConfigured(): boolean {
  return config() !== null;
}

async function signedPost(action: 'upload' | 'destroy', params: Record<string, string>, file?: Blob) {
  const cfg = config();
  if (!cfg) throw new Error('Cloudinary não configurado.');
  const signed: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(signed)
    .sort()
    .map((k) => `${k}=${signed[k]}`)
    .join('&');
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.append(k, v);
  form.append('api_key', cfg.key);
  form.append('signature', crypto.createHash('sha1').update(toSign + cfg.secret).digest('hex'));
  if (file) form.append('file', file);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloud}/image/${action}`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw new Error(`Cloudinary ${action}: HTTP ${res.status}`);
  return (await res.json()) as { secure_url?: string; result?: string };
}

export async function uploadImage(buffer: Buffer, name: string, mimeType: string): Promise<string> {
  const data = await signedPost(
    'upload',
    { public_id: `${FOLDER}/${name}` },
    new Blob([new Uint8Array(buffer)], { type: mimeType })
  );
  if (!data.secure_url) throw new Error('Cloudinary: resposta sem URL.');
  return data.secure_url;
}

export async function deleteImage(filename: string): Promise<boolean> {
  const publicId = `${FOLDER}/${filename.replace(/\.[^.]+$/, '')}`;
  const data = await signedPost('destroy', { public_id: publicId, invalidate: 'true' });
  return data.result === 'ok';
}

export async function listImages() {
  const cfg = config();
  if (!cfg) return [];
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloud}/resources/image/upload?prefix=${encodeURIComponent(`${FOLDER}/`)}&max_results=200`,
    { headers: { Authorization: `Basic ${Buffer.from(`${cfg.key}:${cfg.secret}`).toString('base64')}` } }
  );
  if (!res.ok) throw new Error(`Cloudinary list: HTTP ${res.status}`);
  const data = (await res.json()) as {
    resources?: { public_id: string; format: string; secure_url: string; bytes: number; created_at: string }[];
  };
  return (data.resources || [])
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => ({
      filename: `${r.public_id.slice(FOLDER.length + 1)}.${r.format}`,
      url: r.secure_url,
      size: r.bytes,
      updatedAtIso: r.created_at,
    }));
}
