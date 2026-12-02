import type { EquipmentCategoryId, EquipmentItem } from '../data/catalog';
import type { SiteSettingsRecord } from '../types/erp';

export function safeExternalHref(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed || trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  return safeExternalHref(trimmed) !== null;
}

export function parseEquipmentImagesMap(rawJson?: string): Record<string, string> {
  if (!rawJson) return {};
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && isSafeImageUrl(v)) {
        out[k] = v.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function resolveCategoryImage(
  categoryId: EquipmentCategoryId,
  defaultUrl: string,
  settings: SiteSettingsRecord
): string {
  if (categoryId === 'domesticos' && isSafeImageUrl(settings.catDomesticImageUrl)) {
    return settings.catDomesticImageUrl!.trim();
  }
  if (categoryId === 'comerciais-industriais' && isSafeImageUrl(settings.catIndustrialImageUrl)) {
    return settings.catIndustrialImageUrl!.trim();
  }
  if (categoryId === 'eletronica-informatica' && isSafeImageUrl(settings.catElectronicsImageUrl)) {
    return settings.catElectronicsImageUrl!.trim();
  }
  return defaultUrl;
}

export function resolveEquipmentImage(
  equipment: Pick<EquipmentItem, 'slug' | 'categoryId' | 'imageUrl'>,
  settings: SiteSettingsRecord
): string {
  const customMap = parseEquipmentImagesMap(settings.equipmentImagesJson);
  const specific = customMap[equipment.slug];
  if (specific && isSafeImageUrl(specific)) {
    return specific;
  }
  return resolveCategoryImage(equipment.categoryId, equipment.imageUrl, settings);
}

export async function uploadAdminImageFile(file: File, idToken: string): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type.toLowerCase())) {
    throw new Error('Formato não suportado. Utilize JPG, PNG, WEBP ou GIF.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('A imagem excede o limite de 5 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler ficheiro de imagem.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/admin/upload-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      dataBase64: dataUrl,
    }),
  });

  const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Erro ao carregar imagem para o servidor.');
  }
  return data.url;
}
