import type { EquipmentCategoryId, EquipmentItem } from '../data/catalog';
import type { ServicePageData } from '../data/services';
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
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/aistudio/')
  ) {
    return !trimmed.includes('..');
  }
  return safeExternalHref(trimmed) !== null;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeVideoId(rawUrl?: string): string | null {
  const safe = safeExternalHref(rawUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let candidate: string | null = null;

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      candidate = seg;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'watch' || parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v');
      } else if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'v') {
        candidate = parts[1] || null;
      }
    }

    if (!candidate || !YOUTUBE_ID_REGEX.test(candidate)) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(videoId: string): string {
  const cleanId = YOUTUBE_ID_REGEX.test(videoId) ? videoId : '';
  return cleanId ? `https://www.youtube-nocookie.com/embed/${cleanId}?rel=0&modestbranding=1` : '';
}

export function getYouTubeWatchUrl(videoId: string): string {
  const cleanId = YOUTUBE_ID_REGEX.test(videoId) ? videoId : '';
  return cleanId ? `https://www.youtube.com/watch?v=${cleanId}` : 'https://www.youtube.com';
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  const cleanId = YOUTUBE_ID_REGEX.test(videoId) ? videoId : '';
  return cleanId ? `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg` : '';
}

export interface ParsedGoogleMapsLink {
  valid: boolean;
  canonicalUrl: string | null;
  isShortLink: boolean;
  coordinates: { lat: number; lng: number } | null;
  placeLabel: string | null;
  searchQuery: string | null;
}

function isValidLatLngPair(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

function isAllowedGoogleMapsHost(hostname: string, pathname: string, searchParams: URLSearchParams): { allowed: boolean; isShort: boolean } {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'maps.app.goo.gl') {
    return { allowed: pathname.length > 1, isShort: true };
  }
  if (host === 'goo.gl') {
    return { allowed: pathname.startsWith('/maps/'), isShort: true };
  }
  if (/^maps\.google\.[a-z.]{2,10}$/.test(host)) {
    return { allowed: true, isShort: false };
  }
  if (/^google\.[a-z.]{2,10}$/.test(host)) {
    const isMapsPath = pathname === '/maps' || pathname.startsWith('/maps/');
    const hasMapQuery = searchParams.has('q') || searchParams.has('query') || searchParams.has('ll');
    return { allowed: isMapsPath || hasMapQuery, isShort: false };
  }
  return { allowed: false, isShort: false };
}

export function safeGoogleMapsHref(url?: string): string | null {
  const safe = safeExternalHref(url);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return null;
    const { allowed } = isAllowedGoogleMapsHost(parsed.hostname, parsed.pathname, parsed.searchParams);
    return allowed ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function parseGoogleMapsUrl(rawUrl?: string): ParsedGoogleMapsLink {
  const canonicalUrl = safeGoogleMapsHref(rawUrl);
  if (!canonicalUrl) {
    return {
      valid: false,
      canonicalUrl: null,
      isShortLink: false,
      coordinates: null,
      placeLabel: null,
      searchQuery: null,
    };
  }

  try {
    const parsed = new URL(canonicalUrl);
    const { isShort } = isAllowedGoogleMapsHost(parsed.hostname, parsed.pathname, parsed.searchParams);
    let coordinates: { lat: number; lng: number } | null = null;
    let placeLabel: string | null = null;
    let searchQuery: string | null = null;

    // 1. Exact pin marker coords in data parameter (!3dLAT!4dLNG)
    const dataPinMatch = canonicalUrl.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    if (dataPinMatch) {
      const lat = Number(dataPinMatch[1]);
      const lng = Number(dataPinMatch[2]);
      if (isValidLatLngPair(lat, lng)) {
        coordinates = { lat, lng };
      }
    }

    // 2. Viewport/center coords in path (@LAT,LNG)
    if (!coordinates) {
      const atMatch = parsed.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
      if (atMatch) {
        const lat = Number(atMatch[1]);
        const lng = Number(atMatch[2]);
        if (isValidLatLngPair(lat, lng)) {
          coordinates = { lat, lng };
        }
      }
    }

    // 3. Query params (?q=lat,lng | ?query=lat,lng | ?ll=lat,lng | ?center=lat,lng | ?destination=lat,lng)
    for (const key of ['q', 'query', 'll', 'center', 'destination']) {
      const val = parsed.searchParams.get(key)?.trim();
      if (!val) continue;
      const coordMatch = val.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
      if (coordMatch) {
        if (!coordinates) {
          const lat = Number(coordMatch[1]);
          const lng = Number(coordMatch[2]);
          if (isValidLatLngPair(lat, lng)) {
            coordinates = { lat, lng };
          }
        }
      } else if (!searchQuery) {
        searchQuery = val.slice(0, 200);
      }
    }

    // 4. Place name in /maps/place/<Name>/
    const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/);
    if (placeMatch?.[1]) {
      try {
        const decoded = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
        if (decoded && !/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/.test(decoded)) {
          placeLabel = decoded.slice(0, 160);
        }
      } catch {
        // Ignore malformed percent encoding
      }
    }

    return {
      valid: true,
      canonicalUrl,
      isShortLink: isShort,
      coordinates,
      placeLabel,
      searchQuery: searchQuery || placeLabel,
    };
  } catch {
    return {
      valid: false,
      canonicalUrl: null,
      isShortLink: false,
      coordinates: null,
      placeLabel: null,
      searchQuery: null,
    };
  }
}

export function buildGoogleMapsDirectionsUrl(opts: {
  coordinates?: { lat: number; lng: number } | null;
  address?: string;
}): string {
  if (opts.coordinates && isValidLatLngPair(opts.coordinates.lat, opts.coordinates.lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${opts.coordinates.lat},${opts.coordinates.lng}`;
  }
  const query = encodeURIComponent((opts.address || 'Golf 2 Rua dos Principes Luanda Angola').trim());
  return `https://www.google.com/maps/dir/?api=1&destination=${query}`;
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

const LOCAL_CATEGORY_FALLBACKS: Record<EquipmentCategoryId, string> = {
  domesticos: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
  'comerciais-industriais': '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
  'eletronica-informatica': '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
};

const LOCAL_SERVICE_FALLBACKS: Record<string, string> = {
  'reparacao-electrodomesticos': '/src/assets/images/cat_home_appliances_1796190587702.jpg',
  'manutencao-preventiva': '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
  'manutencao-correctiva': '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
  'instalacao-equipamentos': '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
  'assistencia-eletronica': '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
  'reparacao-placas-eletronicas': '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg',
  'reparacao-placas': '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg',
  'sistemas-comando': '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
  'assistencia-industrial': '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
  'assistencia-comercial': '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
  'instalacoes-eletricas': '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
  'informatica-comercial': '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
};

export function getCategoryFallbackImage(categoryId: EquipmentCategoryId): string {
  return LOCAL_CATEGORY_FALLBACKS[categoryId] || '/src/assets/images/hero_amatec_lab_1796190587336.jpg';
}

export function getServiceFallbackImage(slug?: string): string {
  if (slug && LOCAL_SERVICE_FALLBACKS[slug]) {
    return LOCAL_SERVICE_FALLBACKS[slug];
  }
  return '/src/assets/images/hero_amatec_lab_1796190587336.jpg';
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
  return isSafeImageUrl(defaultUrl) ? defaultUrl : getCategoryFallbackImage(categoryId);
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

export function parseServiceBannersMap(rawJson?: string): Record<string, string> {
  return parseEquipmentImagesMap(rawJson);
}

export function resolveServiceBannerImage(
  service: Pick<ServicePageData, 'slug' | 'defaultBannerImageUrl'>,
  settings: SiteSettingsRecord
): string {
  const customMap = parseServiceBannersMap(settings.serviceBannersJson);
  const specific = customMap[service.slug];
  if (specific && isSafeImageUrl(specific)) {
    return specific;
  }
  return isSafeImageUrl(service.defaultBannerImageUrl)
    ? service.defaultBannerImageUrl
    : getServiceFallbackImage(service.slug);
}

// Reduz fotografias grandes antes do envio. Se o navegador não conseguir, envia o original.
async function shrinkImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}

export async function uploadAdminImageFile(original: File, idToken: string): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(original.type.toLowerCase())) {
    throw new Error('Formato não suportado. Utilize JPG, PNG, WEBP ou GIF.');
  }
  const file = await shrinkImage(original);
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

  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || `Erro ao carregar imagem para o servidor (HTTP ${res.status}).`);
  }
  return data.url;
}
