import { EQUIPMENT_CATALOG } from '../src/data/catalog.ts';
import { SERVICES_CATALOG } from '../src/data/services.ts';
import { buildJobPostingJsonLd, isJobPubliclyActive } from '../src/data/careers.ts';
import type { JobPostingRecord } from '../src/types/erp.ts';

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  status: 200 | 404 | 410;
  noindex?: boolean;
  ogImage?: string;
  jsonLd?: Record<string, unknown>;
}

const STATIC: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Ama Tec — Assistência Técnica de Equipamentos Eletrónicos em Luanda',
    description:
      'Assistência técnica de equipamentos eletrónicos, eletrodomésticos, informática e industriais em Luanda. Peça o seu agendamento online.',
  },
  '/sobre-nos': { title: 'Sobre a Ama Tec | Assistência Técnica em Luanda', description: 'Conheça a Ama Tec, a sua assistência técnica de equipamentos eletrónicos em Luanda.' },
  '/servicos': { title: 'Serviços de Assistência Técnica | Ama Tec', description: 'Reparação de eletrodomésticos, equipamentos industriais, eletrónica e informática em Luanda.' },
  '/equipamentos': { title: 'Equipamentos que Reparamos | Ama Tec', description: 'Catálogo de equipamentos reparados pela Ama Tec em Luanda.' },
  '/agendamento': { title: 'Agendar Assistência Técnica | Ama Tec', description: 'Peça o seu agendamento de assistência técnica online. Resposta rápida da equipa Ama Tec.' },
  '/como-funciona': { title: 'Como Funciona | Ama Tec', description: 'Veja como funciona o atendimento da Ama Tec: pedido, diagnóstico, orçamento e reparação.' },
  '/portfolio': { title: 'Portfólio e Galeria | Ama Tec', description: 'Trabalhos e equipamentos reparados pela equipa Ama Tec.' },
  '/resultados': { title: 'Resultados | Ama Tec', description: 'Resultados e indicadores da Ama Tec.' },
  '/blog': { title: 'Blog | Ama Tec', description: 'Dicas de manutenção e novidades da Ama Tec.' },
  '/contactos': { title: 'Contactos | Ama Tec', description: 'Contacte a Ama Tec em Luanda por telefone, WhatsApp ou email.' },
  '/politica-de-privacidade': { title: 'Política de Privacidade | Ama Tec', description: 'Como a Ama Tec trata os seus dados pessoais.' },
  '/cookies': { title: 'Política de Cookies | Ama Tec', description: 'Como o site da Ama Tec utiliza armazenamento local e cookies.' },
  '/portal-cliente': { title: 'Acompanhar Assistência | Ama Tec', description: 'Acompanhe o estado do seu pedido de assistência técnica no Portal do Cliente da Ama Tec.' },
  '/carreiras': {
    title: 'AMA TEC CARREIRAS — Trabalhe Connosco | Luanda, Angola',
    description:
      'Portal institucional de recrutamento, vagas de emprego e programa de estágios da Ama Tec em Luanda, Angola.',
  },
  '/carreiras/quem-somos': {
    title: 'Quem Somos — Cultura e História desde 2019 | Ama Tec Carreiras',
    description:
      'Conheça a história da Ama Tec desde 2019, a missão, valores técnicos e áreas de crescimento profissional em Angola.',
  },
  '/carreiras/vagas': {
    title: 'Vagas e Oportunidades | Ama Tec Carreiras',
    description:
      'Consulte oportunidades de emprego, estágio curricular, estágio profissional ou envie uma candidatura espontânea para a Ama Tec.',
  },
  '/carreiras/estagios': {
    title: 'Programa de Estágios Curriculares e Profissionais | Ama Tec Carreiras',
    description:
      'Candidate-se a estágios curriculares e profissionais em electrónica, eletrotecnia, refrigeração, informática e gestão em Luanda.',
  },
  '/carreiras/candidatura': {
    title: 'Submeter Candidatura | Ama Tec Carreiras',
    description:
      'Formulário oficial de candidatura a vagas, estágios ou banco de talentos da Ama Tec integrado ao Ama Tec 365.',
  },
  '/carreiras/acompanhar': {
    title: 'Acompanhar Candidatura | Ama Tec Carreiras',
    description:
      'Consulte com segurança o estado da sua candidatura na Ama Tec usando o código único e verificação OTP.',
  },
};

const NO_INDEX_PREFIXES = ['/admin', '/erp-admin', '/login', '/carreiras/acompanhar'];

export function resolvePageMeta(
  rawPath: string,
  publishedJobs: JobPostingRecord[] = []
): PageMeta {
  const p = (rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/').toLowerCase();

  if (STATIC[p]) {
    return {
      ...STATIC[p],
      path: p,
      status: 200,
      noindex: NO_INDEX_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`)),
    };
  }

  const svc = p.match(/^\/servicos\/([a-z0-9-]+)$/);
  if (svc) {
    const s = SERVICES_CATALOG.find((x) => x.slug === svc[1]);
    if (s) {
      return {
        title: s.seoTitle,
        description: s.seoDescription,
        path: p,
        status: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: s.title,
          description: s.seoDescription,
          areaServed: { '@type': 'City', name: 'Luanda' },
          provider: { '@type': 'LocalBusiness', name: 'Ama Tec' },
        },
      };
    }
  }
  const eq = p.match(/^\/equipamentos\/([a-z0-9-]+)$/);
  if (eq) {
    const e = EQUIPMENT_CATALOG.find((x) => x.slug === eq[1]);
    if (e) return { title: e.seoTitle, description: e.seoDescription, path: p, status: 200 };
  }

  const jobMatch = p.match(/^\/carreiras\/vaga\/([a-z0-9_-]{3,128})$/);
  if (jobMatch) {
    const slug = jobMatch[1];
    const found = publishedJobs.find((j) => j.slug.toLowerCase() === slug);
    if (found && isJobPubliclyActive(found)) {
      return {
        title: `${found.title} (${found.code}) | Ama Tec Carreiras`,
        description: `${found.department} · ${found.location}. ${found.description.slice(0, 150)}`,
        path: p,
        status: 200,
        ogImage: found.ogImageUrl,
        jsonLd: buildJobPostingJsonLd(found),
      };
    }
    if (found && !isJobPubliclyActive(found)) {
      return {
        title: `Vaga Encerrada — ${found.title} | Ama Tec Carreiras`,
        description: 'Esta oportunidade já não se encontra aberta para novas candidaturas.',
        path: p,
        status: 410,
        noindex: true,
      };
    }
    return {
      title: 'Oportunidade de Carreira | Ama Tec Carreiras',
      description: 'Consulte as oportunidades actuais ou envie candidatura espontânea no portal Ama Tec Carreiras.',
      path: p,
      status: 200,
      noindex: true,
    };
  }

  if (/^\/carreiras\/candidatura\/[a-z0-9_-]{3,128}$/.test(p)) {
    return {
      title: 'Candidatura Online | Ama Tec Carreiras',
      description: STATIC['/carreiras/candidatura'].description,
      path: p,
      status: 200,
      noindex: true,
    };
  }

  if (p === '/galeria') return { ...STATIC['/portfolio'], path: '/portfolio', status: 200 };
  if (/^\/blog\/[a-z0-9_-]{3,128}$/.test(p)) {
    return { title: 'Blog | Ama Tec', description: STATIC['/blog'].description, path: p, status: 200 };
  }
  if (NO_INDEX_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`))) {
    return {
      title: 'Administração | Ama Tec',
      description: 'Área reservada.',
      path: p,
      status: 200,
      noindex: true,
    };
  }
  return {
    title: 'Página não encontrada | Ama Tec',
    description: 'A página que procura não existe.',
    path: p,
    status: 404,
    noindex: true,
  };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Injeta title/description/canonical/OG no HTML antes de o enviar (para crawlers sem JavaScript). */
export function injectPageMeta(html: string, meta: PageMeta, baseUrl: string): string {
  const url = `${baseUrl}${meta.path === '/' ? '' : meta.path}`;
  const rawImg = (meta.ogImage || '').trim();
  const image = rawImg.startsWith('https://')
    ? rawImg
    : rawImg.startsWith('/')
      ? `${baseUrl}${rawImg}`
      : `${baseUrl}/og-default.jpg`;
  const noindex =
    meta.noindex === true ||
    meta.status === 404 ||
    meta.status === 410 ||
    NO_INDEX_PREFIXES.some((x) => meta.path.startsWith(x));
  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`);
  out = out.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`);
  out = out.replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${esc(meta.title)}$2`);
  out = out.replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`);
  out = out.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/, `$1${esc(url)}$2`);
  const extra = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:site_name" content="Ama Tec" />`,
    `<meta property="og:locale" content="pt_AO" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...(noindex ? [`<meta name="robots" content="noindex, nofollow" />`] : []),
    ...(meta.jsonLd
      ? [
          `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`,
        ]
      : []),
  ].join('\n    ');
  out = out.replace('</head>', `    ${extra}\n  </head>`);
  return out;
}
