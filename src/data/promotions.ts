import type { PromotionFormat, PromotionItemRecord } from '../types/erp';

export const PROMOTION_FORMATS: Array<{
  id: PromotionFormat;
  label: string;
  network: string;
  width: number;
  height: number;
  aspectClass: string;
}> = [
  {
    id: '4:5',
    label: 'Feed 4:5 (1080×1350)',
    network: 'Instagram & Facebook Feed',
    width: 1080,
    height: 1350,
    aspectClass: 'aspect-[4/5]',
  },
  {
    id: '1:1',
    label: 'Quadrado 1:1 (1080×1080)',
    network: 'Instagram, Facebook & WhatsApp',
    width: 1080,
    height: 1080,
    aspectClass: 'aspect-square',
  },
  {
    id: '9:16',
    label: 'Stories / Status 9:16 (1080×1920)',
    network: 'Stories, Reels & WhatsApp Status',
    width: 1080,
    height: 1920,
    aspectClass: 'aspect-[9/16]',
  },
  {
    id: '16:9',
    label: 'Banner 16:9 (1200×675)',
    network: 'Site, LinkedIn & Capa',
    width: 1200,
    height: 675,
    aspectClass: 'aspect-[16/9]',
  },
];

export function getPromotionFormatMeta(format: PromotionFormat) {
  return PROMOTION_FORMATS.find((f) => f.id === format) || PROMOTION_FORMATS[0];
}

export const DEFAULT_PROMOTIONS: PromotionItemRecord[] = [
  {
    id: 'campanha-maquinas-cafe',
    title: 'Reparação e Manutenção de Máquinas de Café',
    subtitle:
      'Assistência técnica para máquinas domésticas, de cápsula, expresso bar e profissionais. Não cobramos deslocação em Luanda — orçamento antes da execução.',
    badge: 'Destaque',
    imageUrl: '/assets/aistudio/IMG-20260622-WA0035_482249f5.jpg',
    imageFit: 'contain',
    format: '4:5',
    serviceCategoryId: 'maquinas-cafe',
    ctaLabel: 'Solicitar orçamento',
    ctaUrl: '/agendamento?servico=reparacao-electrodomesticos&equipamento=maquinas-cafe',
    whatsappText:
      'Olá Ama Tec, vi a campanha de reparação e manutenção de máquinas de café no site e gostaria de pedir um orçamento.',
    adCaption:
      '☕ A sua máquina de café perdeu pressão, não aquece ou tem fuga?\n\nNa Ama Tec reparamos máquinas domésticas, de cápsula, expresso bar e profissionais:\n✅ Limpeza interna e descalcificação\n✅ Placas electrónicas, bombas e aquecimento\n✅ Diagnóstico técnico rigoroso\n✅ Não cobramos deslocação em Luanda\n✅ Orçamento apresentado antes da execução\n\n📲 WhatsApp: +244 930 372 597\n🌐 Agende já: https://amatec.ao/servicos#maquinas-cafe\n📍 Golf 2, Rua dos Príncipes, Luanda\n\n#AmaTec #Luanda #Angola #MaquinasDeCafe #AssistenciaTecnica #Manutencao',
    published: true,
    isDefaultSource: true,
  },
];

export function buildSocialCaption(opts: {
  title: string;
  subtitle: string;
  highlights: string[];
  serviceCategoryId?: string;
  whatsappNumber: string;
  address: string;
}): string {
  const cleanHighlights = opts.highlights.map((h) => h.trim()).filter(Boolean);
  const serviceUrl = opts.serviceCategoryId
    ? `https://amatec.ao/servicos#${opts.serviceCategoryId}`
    : 'https://amatec.ao/servicos';

  const lines: string[] = [
    `🔧 ${opts.title.trim()}`,
    '',
    opts.subtitle.trim() || 'Assistência técnica profissional de equipamentos electrónicos em Luanda.',
    '',
  ];

  if (cleanHighlights.length > 0) {
    for (const h of cleanHighlights) {
      lines.push(`• ${h}`);
    }
    lines.push('');
  }

  lines.push(
    '✅ Não cobramos deslocação em Luanda',
    '✅ Orçamento apresentado antes da execução',
    '',
    `📲 WhatsApp: ${opts.whatsappNumber}`,
    `🌐 ${serviceUrl}`,
    `📍 ${opts.address}`,
    '',
    '#AmaTec #Luanda #Angola #AssistenciaTecnica #Reparacao #Manutencao'
  );

  return lines.join('\n');
}
