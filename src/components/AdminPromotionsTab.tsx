import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { UNIFIED_SERVICE_CATEGORIES } from '../data/serviceCategories';
import {
  PROMOTION_FORMATS,
  buildSocialCaption,
  getPromotionFormatMeta,
} from '../data/promotions';
import { AMA_TEC_INFO } from '../data/defaultContent';
import {
  deletePromotionItemAdmin,
  recordPromotionAuditLogAdmin,
  savePromotionItemAdmin,
  togglePromotionPublishAdmin,
  updatePromotionItemAdmin,
} from '../lib/erpService';
import { ImagePickerField, type GalleryImageOption } from './ImagePickerField';
import type {
  PromotionFormat,
  PromotionImageFit,
  PromotionItemRecord,
  SiteSettingsRecord,
} from '../types/erp';

type AdTheme = 'navy' | 'blue' | 'light';

interface AdminPromotionsTabProps {
  user: User;
  items: PromotionItemRecord[];
  settings: SiteSettingsRecord;
  galleryOptions: GalleryImageOption[];
  onUploaded: () => void;
  onFeedback: (msg: string, variant?: 'success' | 'error') => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = Math.round((img.naturalHeight - sh) * 0.12);
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export function AdminPromotionsTab({
  user,
  items,
  settings,
  galleryOptions,
  onUploaded,
  onFeedback,
}: AdminPromotionsTabProps) {
  const [subTab, setSubTab] = useState<'creator' | 'list'>('creator');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Campaign CRUD form state
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formBadge, setFormBadge] = useState('Campanha');
  const [formImageUrl, setFormImageUrl] = useState(
    '/assets/aistudio/IMG-20260622-WA0035_482249f5.jpg'
  );
  const [formImageFit, setFormImageFit] = useState<PromotionImageFit>('contain');
  const [formFormat, setFormFormat] = useState<PromotionFormat>('4:5');
  const [formCategoryId, setFormCategoryId] = useState('maquinas-cafe');
  const [formCtaLabel, setFormCtaLabel] = useState('Solicitar orçamento');
  const [formCtaUrl, setFormCtaUrl] = useState('/agendamento');
  const [formWhatsappText, setFormWhatsappText] = useState('');
  const [formCaption, setFormCaption] = useState('');
  const [formValidUntil, setFormValidUntil] = useState('');
  const [formPublished, setFormPublished] = useState(true);
  const [savingForm, setSavingForm] = useState(false);

  // Social Ad Creator (Canvas) state
  const [adFormat, setAdFormat] = useState<PromotionFormat>('4:5');
  const [adTheme, setAdTheme] = useState<AdTheme>('navy');
  const [adCategoryId, setAdCategoryId] = useState('maquinas-cafe');
  const [adBadge, setAdBadge] = useState('ASSISTÊNCIA TÉCNICA');
  const [adHeadline, setAdHeadline] = useState(
    'Reparação e Manutenção de Máquinas de Café'
  );
  const [adSubtitle, setAdSubtitle] = useState(
    'Especialistas em máquinas domésticas e profissionais em Luanda.'
  );
  const [adBulletsText, setAdBulletsText] = useState(
    'Limpeza interna e descalcificação\nPlacas, bombas e aquecimento\nMáquinas de cápsula e expresso\nOrçamento antes da execução'
  );
  const [adCta, setAdCta] = useState('Peça orçamento no WhatsApp');
  const [adImageUrl, setAdImageUrl] = useState(
    UNIFIED_SERVICE_CATEGORIES[0].imageUrl
  );
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const whatsappDisplay = settings.whatsappNumber || AMA_TEC_INFO.whatsappPrimary;
  const addressDisplay = settings.address || AMA_TEC_INFO.address;
  const emailDisplay = settings.email || AMA_TEC_INFO.email;

  const adHighlights = adBulletsText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  const generatedCaption = buildSocialCaption({
    title: adHeadline,
    subtitle: adSubtitle,
    highlights: adHighlights,
    serviceCategoryId: adCategoryId,
    whatsappNumber: whatsappDisplay,
    address: addressDisplay,
  });

  // Load selected image onto Image element for crisp canvas export
  useEffect(() => {
    if (!adImageUrl) {
      setLoadedImg(null);
      return;
    }
    let cancelled = false;
    setCanvasError(null);
    const img = new Image();
    if (/^https?:\/\//i.test(adImageUrl)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (!cancelled) setLoadedImg(img);
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImg(null);
        setCanvasError(
          'Não foi possível carregar esta imagem no editor (verifique CORS ou escolha uma imagem enviada pelo servidor).'
        );
      }
    };
    img.src = adImageUrl;
    return () => {
      cancelled = true;
    };
  }, [adImageUrl]);

  // Render live Canvas preview whenever inputs change
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const meta = getPromotionFormatMeta(adFormat);
    const W = meta.width;
    const H = meta.height;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette =
      adTheme === 'navy'
        ? {
            bg: '#0B1F3A',
            surface: '#123E68',
            text: '#FFFFFF',
            muted: '#CBD5E1',
            accent: '#F2B84B',
            accentText: '#0B1F3A',
            divider: 'rgba(255,255,255,0.16)',
            footerBg: '#061830',
          }
        : adTheme === 'blue'
          ? {
              bg: '#123E68',
              surface: '#0B1F3A',
              text: '#FFFFFF',
              muted: '#E2E8F0',
              accent: '#F2B84B',
              accentText: '#0B1F3A',
              divider: 'rgba(255,255,255,0.18)',
              footerBg: '#0B1F3A',
            }
          : {
              bg: '#FFFFFF',
              surface: '#F5F8FB',
              text: '#0B1F3A',
              muted: '#475569',
              accent: '#0B1F3A',
              accentText: '#FFFFFF',
              divider: '#CBD5E1',
              footerBg: '#0B1F3A',
            };

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    const isWide = adFormat === '16:9' || adFormat === '16:10';
    const pad = Math.round(Math.min(W, H) * 0.055);
    const footerH = isWide ? 82 : Math.round(H * 0.105);

    if (isWide) {
      // Split horizontal layout (text left, photo right)
      const contentH = H - footerH;
      const rightX = Math.round(W * 0.56);
      const rightW = W - rightX;

      if (loadedImg) {
        drawCoverImage(ctx, loadedImg, rightX, 0, rightW, contentH);
        // Subtle fade edge into background
        const grad = ctx.createLinearGradient(rightX, 0, rightX + 90, 0);
        grad.addColorStop(0, palette.bg);
        grad.addColorStop(1, 'rgba(11,31,58,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(rightX, 0, 90, contentH);
      } else {
        ctx.fillStyle = palette.surface;
        ctx.fillRect(rightX, 0, rightW, contentH);
      }

      // Brand header
      ctx.fillStyle = palette.accent;
      ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('AMA TEC', pad, pad + 26);

      ctx.fillStyle = palette.muted;
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(adBadge.toUpperCase().slice(0, 32), pad, pad + 62);

      // Headline
      const textMaxW = rightX - pad * 1.6;
      ctx.fillStyle = palette.text;
      ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
      let y = pad + 122;
      for (const line of wrapCanvasText(ctx, adHeadline, textMaxW).slice(0, 3)) {
        ctx.fillText(line, pad, y);
        y += 54;
      }

      // Subtitle
      ctx.fillStyle = palette.muted;
      ctx.font = '400 22px system-ui, -apple-system, sans-serif';
      y += 6;
      for (const line of wrapCanvasText(ctx, adSubtitle, textMaxW).slice(0, 2)) {
        ctx.fillText(line, pad, y);
        y += 30;
      }

      // Bullets (top 3 for wide)
      y += 16;
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      for (const b of adHighlights.slice(0, 3)) {
        ctx.fillStyle = palette.accent;
        ctx.fillText('✓', pad, y);
        ctx.fillStyle = palette.text;
        ctx.fillText(b.slice(0, 42), pad + 28, y);
        y += 32;
      }

      // CTA Pill
      const ctaY = Math.min(contentH - 76, Math.max(y + 18, contentH - 86));
      ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
      const ctaW = Math.min(textMaxW, ctx.measureText(adCta).width + 64);
      drawRoundedRect(ctx, pad, ctaY, ctaW, 54, 14);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = palette.accentText;
      ctx.fillText(adCta, pad + 32, ctaY + 34);
    } else {
      // Vertical / Square layout: Brand bar + Headline + Photo + Bullets + Policy + CTA + Footer
      const isTall = adFormat === '9:16';
      const isSquare = adFormat === '1:1';
      let y = pad;

      // Top brand row
      ctx.fillStyle = adTheme === 'light' ? '#0B1F3A' : '#F2B84B';
      drawRoundedRect(ctx, pad, y, 16, 44, 6);
      ctx.fill();

      ctx.fillStyle = palette.text;
      ctx.font = `bold ${isTall ? 40 : 34}px system-ui, -apple-system, sans-serif`;
      ctx.fillText('AMA TEC', pad + 30, y + 34);

      // Right policy chip
      const policyLabel = 'Sem taxa de deslocação';
      ctx.font = `bold ${isSquare ? 19 : 21}px system-ui, -apple-system, sans-serif`;
      const chipW = ctx.measureText(policyLabel).width + 34;
      drawRoundedRect(ctx, W - pad - chipW, y + 2, chipW, 42, 10);
      ctx.fillStyle = adTheme === 'light' ? '#0B1F3A' : 'rgba(242,184,75,0.18)';
      ctx.fill();
      ctx.strokeStyle = adTheme === 'light' ? '#0B1F3A' : '#F2B84B';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = adTheme === 'light' ? '#FFFFFF' : '#F2B84B';
      ctx.fillText(policyLabel, W - pad - chipW + 17, y + 30);

      y += isTall ? 105 : isSquare ? 78 : 88;

      // Eyebrow badge
      ctx.fillStyle = adTheme === 'light' ? '#123E68' : '#F2B84B';
      ctx.font = `bold ${isSquare ? 21 : 24}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(adBadge.toUpperCase().slice(0, 36), pad, y);
      y += isTall ? 68 : isSquare ? 52 : 58;

      // Headline
      const headlineSize = isTall ? 68 : isSquare ? 54 : 60;
      const maxTextW = W - pad * 2;
      ctx.fillStyle = palette.text;
      ctx.font = `bold ${headlineSize}px system-ui, -apple-system, sans-serif`;
      const headlineLines = wrapCanvasText(ctx, adHeadline, maxTextW).slice(0, isSquare ? 2 : 3);
      for (const line of headlineLines) {
        ctx.fillText(line, pad, y);
        y += Math.round(headlineSize * 1.08);
      }

      // Subtitle
      y += isSquare ? 6 : 12;
      ctx.fillStyle = palette.muted;
      ctx.font = `400 ${isTall ? 32 : 26}px system-ui, -apple-system, sans-serif`;
      for (const line of wrapCanvasText(ctx, adSubtitle, maxTextW).slice(0, 2)) {
        ctx.fillText(line, pad, y);
        y += isTall ? 42 : 34;
      }

      y += isTall ? 34 : 20;

      // Image container
      const bulletsSpace = adHighlights.length > 0 ? (isSquare ? 140 : isTall ? 260 : 185) : 0;
      const ctaSpace = isTall ? 140 : 108;
      const availableForImg = H - footerH - y - bulletsSpace - ctaSpace - 20;
      const imgH = Math.max(isSquare ? 260 : 320, Math.min(isTall ? 720 : 480, availableForImg));

      ctx.save();
      drawRoundedRect(ctx, pad, y, maxTextW, imgH, 24);
      ctx.clip();
      if (loadedImg) {
        drawCoverImage(ctx, loadedImg, pad, y, maxTextW, imgH);
      } else {
        ctx.fillStyle = palette.surface;
        ctx.fillRect(pad, y, maxTextW, imgH);
        ctx.fillStyle = palette.muted;
        ctx.font = '600 28px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Escolha uma fotografia à esquerda', W / 2, y + imgH / 2);
        ctx.textAlign = 'left';
      }
      ctx.restore();

      // Subtle border around image
      drawRoundedRect(ctx, pad, y, maxTextW, imgH, 24);
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 2;
      ctx.stroke();

      y += imgH + (isTall ? 44 : 30);

      // Highlights bullets (2-col on square/4:5, 1-col on tall)
      if (adHighlights.length > 0) {
        ctx.font = `600 ${isTall ? 30 : isSquare ? 22 : 25}px system-ui, -apple-system, sans-serif`;
        if (isTall) {
          for (const b of adHighlights) {
            ctx.fillStyle = adTheme === 'light' ? '#123E68' : '#F2B84B';
            ctx.fillText('✓', pad, y);
            ctx.fillStyle = palette.text;
            ctx.fillText(b.slice(0, 44), pad + 40, y);
            y += 52;
          }
        } else {
          const colW = (maxTextW - 32) / 2;
          adHighlights.forEach((b, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const bx = pad + col * (colW + 32);
            const by = y + row * (isSquare ? 42 : 48);
            ctx.fillStyle = adTheme === 'light' ? '#123E68' : '#F2B84B';
            ctx.fillText('✓', bx, by);
            ctx.fillStyle = palette.text;
            const shortB = b.length > 28 ? `${b.slice(0, 27)}…` : b;
            ctx.fillText(shortB, bx + 30, by);
          });
          y += Math.ceil(adHighlights.length / 2) * (isSquare ? 42 : 48) + 18;
        }
      }

      // CTA Pill Button centered
      const ctaH = isTall ? 84 : 68;
      const ctaY = H - footerH - ctaH - (isTall ? 42 : 28);
      ctx.font = `bold ${isTall ? 32 : 27}px system-ui, -apple-system, sans-serif`;
      const ctaTextW = ctx.measureText(adCta).width;
      const ctaW = Math.min(maxTextW, ctaTextW + 96);
      const ctaX = (W - ctaW) / 2;
      drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, ctaH / 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'center';
      ctx.fillText(adCta, W / 2, ctaY + ctaH / 2 + (isTall ? 11 : 9));
      ctx.textAlign = 'left';
    }

    // Bottom dark institutional contact footer
    ctx.fillStyle = palette.footerBg;
    ctx.fillRect(0, H - footerH, W, footerH);
    ctx.fillStyle = '#F2B84B';
    ctx.fillRect(0, H - footerH, W, 4);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${isWide ? 22 : adFormat === '9:16' ? 28 : 24}px system-ui, -apple-system, sans-serif`;
    const footerLine1 = `WhatsApp: ${whatsappDisplay}   ·   amatec.ao`;
    ctx.textAlign = 'center';
    ctx.fillText(footerLine1, W / 2, H - footerH / 2 - 4);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `400 ${isWide ? 17 : adFormat === '9:16' ? 23 : 19}px system-ui, -apple-system, sans-serif`;
    const footerLine2 = `${addressDisplay}   ·   ${emailDisplay}`;
    ctx.fillText(footerLine2, W / 2, H - footerH / 2 + (isWide ? 24 : 30));
    ctx.textAlign = 'left';
  }, [
    adBadge,
    adCta,
    adFormat,
    adHeadline,
    adHighlights,
    adSubtitle,
    adTheme,
    addressDisplay,
    emailDisplay,
    loadedImg,
    whatsappDisplay,
  ]);

  useEffect(() => {
    if (subTab === 'creator') {
      renderCanvas();
    }
  }, [subTab, renderCanvas]);

  const applyServicePreset = (categoryId: string) => {
    setAdCategoryId(categoryId);
    const cat = UNIFIED_SERVICE_CATEGORIES.find((c) => c.id === categoryId);
    if (!cat) return;
    setAdBadge(cat.groupLabel.toUpperCase());
    setAdHeadline(cat.title);
    setAdSubtitle(cat.description.slice(0, 120));
    setAdBulletsText(cat.coveredEquipments.slice(0, 4).join('\n'));
    setAdImageUrl(cat.imageUrl);
  };

  const handleDownload = (mime: 'image/png' | 'image/jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const ext = mime === 'image/png' ? 'png' : 'jpg';
      const dataUrl = canvas.toDataURL(mime, mime === 'image/jpeg' ? 0.88 : undefined);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `amatec-anuncio-${adFormat.replace(':', 'x')}-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onFeedback(`Anúncio exportado em ${ext.toUpperCase()} (${adFormat}).`);
    } catch {
      onFeedback(
        'Não foi possível exportar porque a imagem seleccionada é externa sem permissão CORS. Use uma imagem da galeria local ou envie o ficheiro.',
        'error'
      );
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
      onFeedback('Legenda copiada para colar no Instagram, Facebook ou WhatsApp.');
    } catch {
      onFeedback('Não foi possível copiar automaticamente. Seleccione e copie o texto.', 'error');
    }
  };

  const sendCreatorToCampaignForm = () => {
    setEditingId(null);
    setFormTitle(adHeadline);
    setFormSubtitle(adSubtitle);
    setFormBadge(adBadge.slice(0, 38) || 'Campanha');
    setFormImageUrl(adImageUrl);
    setFormImageFit('cover');
    setFormFormat(adFormat);
    setFormCategoryId(adCategoryId);
    setFormCtaLabel('Solicitar orçamento');
    setFormCtaUrl(adCategoryId ? `/servicos#${adCategoryId}` : '/agendamento');
    setFormWhatsappText(
      `Olá Ama Tec, vi a campanha "${adHeadline}" e gostaria de pedir um orçamento.`
    );
    setFormCaption(generatedCaption);
    setFormValidUntil('');
    setFormPublished(true);
    setSubTab('list');
    onFeedback('Dados do anúncio carregados no formulário. Pode anexar o PNG exportado e guardar.');
  };

  const resetForm = () => {
    setEditingId(null);
    setFormTitle('');
    setFormSubtitle('');
    setFormBadge('Campanha');
    setFormImageUrl('/assets/aistudio/IMG-20260622-WA0035_482249f5.jpg');
    setFormImageFit('contain');
    setFormFormat('4:5');
    setFormCategoryId('maquinas-cafe');
    setFormCtaLabel('Solicitar orçamento');
    setFormCtaUrl('/agendamento');
    setFormWhatsappText('');
    setFormCaption('');
    setFormValidUntil('');
    setFormPublished(true);
  };

  const startEdit = (item: PromotionItemRecord) => {
    if (!item.id) return;
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormSubtitle(item.subtitle || '');
    setFormBadge(item.badge || '');
    setFormImageUrl(item.imageUrl);
    setFormImageFit(item.imageFit || 'contain');
    setFormFormat(item.format || '4:5');
    setFormCategoryId(item.serviceCategoryId || '');
    setFormCtaLabel(item.ctaLabel || 'Solicitar orçamento');
    setFormCtaUrl(item.ctaUrl || '/agendamento');
    setFormWhatsappText(item.whatsappText || '');
    setFormCaption(item.adCaption || '');
    setFormValidUntil(item.validUntil || '');
    setFormPublished(Boolean(item.published));
    setSubTab('list');
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formTitle.trim().length < 2) {
      onFeedback('Indique um título com pelo menos 2 caracteres.', 'error');
      return;
    }
    if (!formImageUrl.trim()) {
      onFeedback('Escolha ou envie uma imagem/banner para a campanha.', 'error');
      return;
    }
    setSavingForm(true);
    try {
      const payload = {
        title: formTitle.trim(),
        subtitle: formSubtitle.trim(),
        badge: formBadge.trim(),
        imageUrl: formImageUrl.trim(),
        imageFit: formImageFit,
        format: formFormat,
        serviceCategoryId: formCategoryId,
        ctaLabel: formCtaLabel.trim() || 'Solicitar orçamento',
        ctaUrl: formCtaUrl.trim() || '/agendamento',
        whatsappText: formWhatsappText.trim(),
        adCaption: formCaption.trim(),
        validUntil: formValidUntil.trim(),
        published: formPublished,
      };
      if (editingId) {
        await updatePromotionItemAdmin(editingId, payload);
        await recordPromotionAuditLogAdmin(
          user.uid,
          user.email || undefined,
          editingId,
          'update',
          `Campanha "${payload.title}" actualizada.`
        );
        onFeedback(`Campanha "${payload.title}" actualizada.`);
      } else {
        const newId = await savePromotionItemAdmin(payload);
        await recordPromotionAuditLogAdmin(
          user.uid,
          user.email || undefined,
          newId,
          'create',
          `Nova campanha "${payload.title}" criada.`
        );
        onFeedback(`Campanha "${payload.title}" publicada na secção Promoções.`);
      }
      resetForm();
    } catch (err) {
      onFeedback(
        err instanceof Error ? err.message : 'Erro ao guardar a campanha.',
        'error'
      );
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggle = async (item: PromotionItemRecord) => {
    if (!item.id) return;
    setBusyId(item.id);
    try {
      const next = !item.published;
      await togglePromotionPublishAdmin(item.id, next);
      await recordPromotionAuditLogAdmin(
        user.uid,
        user.email || undefined,
        item.id,
        next ? 'publish' : 'hide',
        `Campanha "${item.title}" ${next ? 'publicada' : 'ocultada'}.`
      );
      onFeedback(
        next ? `"${item.title}" está agora visível no site.` : `"${item.title}" foi ocultada.`
      );
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao alterar estado.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: PromotionItemRecord) => {
    if (!item.id) return;
    setBusyId(item.id);
    try {
      await deletePromotionItemAdmin(item.id);
      await recordPromotionAuditLogAdmin(
        user.uid,
        user.email || undefined,
        item.id,
        'delete',
        `Campanha "${item.title}" apagada.`
      );
      setConfirmDeleteId(null);
      if (editingId === item.id) resetForm();
      onFeedback(`Campanha "${item.title}" apagada.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao apagar campanha.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho e separadores */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#123E68]" />
            <span>Promoções & Criador de Anúncios para Redes Sociais</span>
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Crie artes prontas para Instagram, Facebook, WhatsApp Status, LinkedIn e site nos tamanhos exactos (4:5, 1:1, 9:16, 16:9, 16:10), exporte em PNG/JPG com legenda pronta e publique directamente na secção <strong>Promoções</strong> do site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/#promocoes"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Ver secção no site</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('creator')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'creator'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Criador de Anúncios</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('list')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'list'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Campanhas no Site ({items.length})</span>
        </button>
      </div>

      {subTab === 'creator' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Painel de controlo */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#0B1F3A]">Configurar anúncio</h3>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Preencher a partir de um serviço
              </label>
              <select
                value={adCategoryId}
                onChange={(e) => applyServicePreset(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
              >
                {UNIFIED_SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.number}. {cat.shortTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Formato</label>
                <select
                  value={adFormat}
                  onChange={(e) => setAdFormat(e.target.value as PromotionFormat)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  {PROMOTION_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Estilo visual</label>
                <select
                  value={adTheme}
                  onChange={(e) => setAdTheme(e.target.value as AdTheme)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  <option value="navy">Azul Escuro Ama Tec</option>
                  <option value="blue">Azul Técnico</option>
                  <option value="light">Claro Editorial</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Etiqueta superior</label>
              <input
                type="text"
                maxLength={40}
                value={adBadge}
                onChange={(e) => setAdBadge(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Título principal</label>
              <input
                type="text"
                maxLength={100}
                value={adHeadline}
                onChange={(e) => setAdHeadline(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Subtítulo / chamada</label>
              <textarea
                rows={2}
                maxLength={180}
                value={adSubtitle}
                onChange={(e) => setAdSubtitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Pontos de destaque (1 por linha, máx. 4)
              </label>
              <textarea
                rows={4}
                value={adBulletsText}
                onChange={(e) => setAdBulletsText(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Botão de acção (CTA)</label>
              <input
                type="text"
                maxLength={40}
                value={adCta}
                onChange={(e) => setAdCta(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1.5">
              <ImagePickerField
                label="Fotografia principal do anúncio"
                value={adImageUrl}
                onChange={setAdImageUrl}
                getIdToken={() => user.getIdToken()}
                galleryOptions={galleryOptions}
                onUploaded={onUploaded}
              />
              <p className="text-[11px] text-slate-500">
                Prefira uma foto real limpa e sem texto em cima.
              </p>
            </div>

            {canvasError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                {canvasError}
              </p>
            )}

            <div className="pt-2 space-y-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload('image/png')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descarregar PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('image/jpeg')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descarregar JPG</span>
                </button>
              </div>
              <button
                type="button"
                onClick={sendCreatorToCampaignForm}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:brightness-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Guardar como campanha no site</span>
              </button>
            </div>
          </div>

          {/* Pré-visualização ao vivo + legenda pronta */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0B1F3A]">Pré-visualização do cartaz</h3>
                  <p className="text-[11px] text-slate-500">
                    {getPromotionFormatMeta(adFormat).network} · {getPromotionFormatMeta(adFormat).width}×
                    {getPromotionFormatMeta(adFormat).height} px
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                  Inclui «Não cobramos deslocação»
                </span>
              </div>

              <div className="bg-[#F5F8FB] border border-slate-200 rounded-xl p-4 flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[620px] w-auto h-auto rounded-lg shadow-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  Legenda pronta para Instagram, Facebook e WhatsApp
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopy(generatedCaption, 'creator')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] cursor-pointer"
                >
                  {copiedKey === 'creator' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar legenda</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans bg-[#F5F8FB] border border-slate-200 rounded-xl p-4 leading-relaxed">
                {generatedCaption}
              </pre>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Formulário CRUD */}
          <form
            onSubmit={handleSaveCampaign}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#0B1F3A]">
                {editingId ? 'Editar campanha' : 'Nova campanha / banner no site'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancelar edição</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Título *</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Reparação de Máquinas de Café"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">Etiqueta</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={formBadge}
                    onChange={(e) => setFormBadge(e.target.value)}
                    placeholder="Destaque"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">Válida até</label>
                  <input
                    type="text"
                    maxLength={32}
                    value={formValidUntil}
                    onChange={(e) => setFormValidUntil(e.target.value)}
                    placeholder="Opcional (ex.: 30/06)"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Descrição curta</label>
              <textarea
                rows={2}
                maxLength={360}
                value={formSubtitle}
                onChange={(e) => setFormSubtitle(e.target.value)}
                placeholder="Resumo da oferta ou serviço destacado."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Formato do banner</label>
                <select
                  value={formFormat}
                  onChange={(e) => setFormFormat(e.target.value as PromotionFormat)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  {PROMOTION_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Enquadramento</label>
                <select
                  value={formImageFit}
                  onChange={(e) => setFormImageFit(e.target.value as PromotionImageFit)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  <option value="contain">Cartaz inteiro (sem cortar texto)</option>
                  <option value="cover">Preencher moldura (foto limpa)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Categoria ligada</label>
                <select
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">Geral</option>
                  {UNIFIED_SERVICE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.number}. {c.shortTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <ImagePickerField
                label="Imagem ou cartaz da campanha *"
                value={formImageUrl}
                onChange={setFormImageUrl}
                getIdToken={() => user.getIdToken()}
                galleryOptions={galleryOptions}
                onUploaded={onUploaded}
              />
              <p className="text-[11px] text-slate-500">
                Pode enviar aqui o PNG/JPG exportado no Criador de Anúncios.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Texto do botão</label>
                <input
                  type="text"
                  maxLength={60}
                  value={formCtaLabel}
                  onChange={(e) => setFormCtaLabel(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Destino do botão</label>
                <input
                  type="text"
                  maxLength={300}
                  value={formCtaUrl}
                  onChange={(e) => setFormCtaUrl(e.target.value)}
                  placeholder="/agendamento ou /servicos#maquinas-cafe"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Legenda para redes sociais (opcional)
              </label>
              <textarea
                rows={3}
                maxLength={1500}
                value={formCaption}
                onChange={(e) => setFormCaption(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formPublished}
                  onChange={(e) => setFormPublished(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Publicar imediatamente na secção Promoções do site</span>
              </label>

              <button
                type="submit"
                disabled={savingForm}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] disabled:opacity-60 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {savingForm
                    ? 'A guardar...'
                    : editingId
                      ? 'Guardar alterações'
                      : 'Adicionar campanha'}
                </span>
              </button>
            </div>
          </form>

          {/* Lista de campanhas guardadas */}
          <div className="space-y-3">
            {items.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                Ainda não guardou campanhas no Firestore. Enquanto isso, o site exibe automaticamente a campanha de destaque inicial (Máquinas de Café).
              </div>
            ) : (
              items.map((item) => {
                const isBusy = busyId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-16 h-20 rounded-lg object-cover bg-[#0B1F3A] border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-[#0B1F3A] truncate">
                            {item.title}
                          </h4>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                              item.published
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {item.published ? 'Publicada' : 'Rascunho'}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F8FB] border border-slate-200 text-slate-600">
                            {item.format}
                          </span>
                        </div>
                        {item.subtitle && (
                          <p className="text-xs text-slate-600 line-clamp-1">{item.subtitle}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200">
                          <span className="text-xs font-semibold text-red-900">Apagar?</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(item)}
                            className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <>
                          {item.adCaption && (
                            <button
                              type="button"
                              onClick={() => void handleCopy(item.adCaption || '', item.id || '')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#123E68] hover:bg-slate-50 cursor-pointer"
                            >
                              {copiedKey === item.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>Legenda</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggle(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {item.published ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(item.id || null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
