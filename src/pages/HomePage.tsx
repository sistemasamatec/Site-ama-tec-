import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  Clock,
  Check,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { LocationMap } from '../components/LocationMap';
import { LiveMetricsSection } from '../components/LiveMetricsSection';
import { PromotionsSection } from '../components/PromotionsSection';
import { PortfolioCardsSkeleton, SkeletonImage } from '../components/Skeleton';
import { SocialBrandIcon } from '../components/SocialBrandIcons';
import { EQUIPMENT_CATEGORIES } from '../data/catalog';
import { AMA_TEC_INFO, DEFAULT_PORTFOLIO_ITEMS, DEFAULT_SITE_SETTINGS } from '../data/defaultContent';
import { UNIFIED_SERVICE_CATEGORIES, resolveLegacyServiceRedirectUrl } from '../data/serviceCategories';
import { useAppContext } from '../context/AppContext';
import { subscribePublicPortfolio } from '../lib/erpService';
import { getCategoryFallbackImage, isSafeImageUrl, resolveCategoryImage } from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { PortfolioItemRecord } from '../types/erp';

const HOME_PORTFOLIO_SWR_KEY = 'public_portfolio_showcase';

export function HomePage() {
  const { settings, trackEvent } = useAppContext();
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const t = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(t);
  }, [location.hash]);
  const [portfolioShowcase, setPortfolioShowcase] = useState<PortfolioItemRecord[]>(() => {
    return readSwrCache<PortfolioItemRecord[]>(HOME_PORTFOLIO_SWR_KEY) || DEFAULT_PORTFOLIO_ITEMS;
  });
  const [portfolioTotalCount, setPortfolioTotalCount] = useState<number>(() => {
    return (readSwrCache<PortfolioItemRecord[]>(HOME_PORTFOLIO_SWR_KEY) || DEFAULT_PORTFOLIO_ITEMS).length;
  });
  const [portfolioLoaded, setPortfolioLoaded] = useState(() =>
    Boolean(readSwrCache<PortfolioItemRecord[]>(HOME_PORTFOLIO_SWR_KEY))
  );

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => setPortfolioLoaded(true), 1200);
    const unsub = subscribePublicPortfolio((remote) => {
      setPortfolioTotalCount(remote.length);
      if (remote.length > 0) {
        const sliced = remote.slice(0, 3);
        setPortfolioShowcase(sliced);
        writeSwrCache(HOME_PORTFOLIO_SWR_KEY, sliced);
      }
      setPortfolioLoaded(true);
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  const homeServiceCategories = UNIFIED_SERVICE_CATEGORIES;

  const differentials = [
    {
      title: 'Não cobramos deslocação',
      text: 'Atendimento em Luanda sem taxa de deslocação, com avaliação no local ou na oficina do Golf 2.',
    },
    {
      title: 'Diagnóstico técnico',
      text: 'Análise instrumental antes de qualquer intervenção, sem suposições.',
    },
    {
      title: 'Comunicação clara',
      text: 'Explicação objectiva do defeito encontrado e das opções técnicas disponíveis.',
    },
    {
      title: 'Orçamento antes da execução',
      text: 'Nenhum trabalho avança sem aprovação prévia do cliente no ERP.',
    },
    {
      title: 'Assistência a particulares e empresas',
      text: 'Atendemos residências, restaurantes, lojas, clínicas, hotéis e instituições.',
    },
    {
      title: 'Acompanhamento dos serviços',
      text: 'Cada pedido gera um código único rastreável no Portal do Cliente.',
    },
  ];

  const howItWorks = [
    'Cliente solicita assistência.',
    'Selecciona equipamento.',
    'Informa o problema.',
    'Escolhe a data pretendida.',
    'Ama Tec confirma o agendamento.',
    'Técnico realiza a avaliação.',
    'Cliente recebe orçamento.',
    'Serviço é executado após aprovação.',
  ];

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, gostaria de agendar uma assistência técnica.'
  )}`;

  return (
    <>
      <SEOHead
        title="Ama Tec — Assistência Técnica Profissional em Luanda | Reparação, Manutenção e Instalação"
        description="AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU). Assistência técnica de equipamento electrónico doméstico, comercial e industrial em Luanda, Angola."
        path="/"
      />

      {/* Secção 1 — Hero principal */}
      <section className="relative overflow-hidden bg-[#061830] text-white">
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-20 pb-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#F2B84B] mb-3">
              {settings.heroBadge || DEFAULT_SITE_SETTINGS.heroBadge}
            </p>
            <h1 className="text-[clamp(2rem,3.4vw,3.15rem)] font-bold leading-[1.09] tracking-tight text-white max-w-xl">
              {settings.heroTitle &&
              settings.heroTitle.trim() !==
                'Assistência Técnica Profissional. Soluções que devolvem vida aos seus equipamentos.'
                ? settings.heroTitle
                : DEFAULT_SITE_SETTINGS.heroTitle}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-lg">
              {settings.heroSubtitle || DEFAULT_SITE_SETTINGS.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/agendamento"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e] transition-colors whitespace-nowrap"
              >
                Solicitar assistência
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', '/')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#123E68] text-white text-sm font-semibold border border-white/15 hover:bg-[#184c7e] transition-colors whitespace-nowrap"
              >
                Falar com um técnico
              </a>
            </div>
            <div className="mt-5 space-y-2 text-xs text-slate-300">
              <p>Não cobramos deslocação em Luanda · Orçamento antes da execução</p>
              <Link
                to="/servicos"
                className="inline-block font-semibold text-white/95 hover:text-[#F2B84B] underline underline-offset-4 decoration-white/50 hover:decoration-[#F2B84B] transition-colors whitespace-nowrap"
              >
                Consultar os nossos serviços
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 [perspective:1200px] lg:pl-4">
            <div className="group relative -mx-4 sm:mx-auto sm:w-full sm:max-w-[720px] lg:max-w-none aspect-[4/5] sm:aspect-[5/4] lg:aspect-auto lg:h-[640px] lg:-mr-6">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-0 rounded-[28px] bg-[#0F335E] border border-white/10 shadow-2xl translate-x-3 translate-y-3 lg:translate-x-4 lg:translate-y-4 transition-transform duration-500 ease-out motion-reduce:transform-none lg:[transform:rotateY(-8deg)_rotateX(2deg)_rotateZ(-0.5deg)] lg:group-hover:[transform:rotateY(-3deg)_rotateX(1deg)_rotateZ(0deg)]"
              />
              <div className="relative w-full h-full rounded-[28px] overflow-hidden border border-white/15 bg-[#123E68] shadow-[0_28px_60px_-16px_rgba(0,0,0,0.65)] transition-transform duration-500 ease-out motion-reduce:transform-none lg:[transform:rotateY(-11deg)_rotateX(2.5deg)_rotateZ(-1.2deg)] lg:group-hover:[transform:rotateY(-4deg)_rotateX(1deg)_rotateZ(0deg)]">
                <SkeletonImage
                  src={
                    isSafeImageUrl(settings.heroImageUrl)
                      ? settings.heroImageUrl
                      : DEFAULT_SITE_SETTINGS.heroImageUrl
                  }
                  fallbackSrc={DEFAULT_SITE_SETTINGS.heroImageUrl}
                  fallbackTitle="Laboratório Técnico Ama Tec"
                  alt="Laboratório técnico de diagnóstico e reparação electrónica da Ama Tec em Luanda"
                  referrerPolicy="no-referrer"
                  wrapperClassName="w-full h-full"
                  className="w-full h-full object-cover object-[50%_30%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061830]/85 via-[#061830]/10 to-transparent flex items-end p-5 sm:p-6 pointer-events-none">
                  <div className="text-xs text-slate-200 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold text-white">Oficina & Atendimento ao Domicílio</span>
                    <span aria-hidden="true">·</span>
                    <span>Golf 2, Rua dos Príncipes, Luanda</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Secção 1.5 — Estatísticas e métricas em tempo real */}
      <LiveMetricsSection
        portfolioCount={portfolioTotalCount}
        whatsappHref={whatsappHref}
        onWhatsappClick={() => trackEvent('whatsapp_click', '/')}
      />

      {/* Secção 2 — Apresentação da empresa */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-[#123E68]">Sobre a empresa</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Experiência técnica especializada ao serviço de particulares e empresas em Angola
            </h2>
            <p className="text-slate-600 leading-relaxed">
              A <strong>{AMA_TEC_INFO.legalName}</strong> actua na assistência técnica de equipamentos electrónicos — abrangendo reparação, manutenção preventiva, manutenção correctiva e instalação.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Operamos com processos estruturados e ligados directamente ao nosso ERP interno, garantindo rastreabilidade por Ordem de Serviço, comunicação transparente e orçamento apresentado antes de qualquer execução.
            </p>
            <div className="pt-2">
              <Link
                to="/sobre-nos"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#123E68] hover:text-[#0B1F3A]"
              >
                Conhecer a história e missão da Ama Tec
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-100">
              <SkeletonImage
                src={
                  isSafeImageUrl(settings.aboutImageUrl)
                    ? settings.aboutImageUrl
                    : DEFAULT_SITE_SETTINGS.aboutImageUrl
                }
                fallbackSrc={DEFAULT_SITE_SETTINGS.aboutImageUrl}
                fallbackTitle="Oficina Técnica Ama Tec"
                alt="Centro técnico especializado Ama Tec em Luanda"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                wrapperClassName="w-full h-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Secção 3 — Serviços unificados (11 categorias numa única área /servicos) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16 space-y-12">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#123E68]">Capacidades técnicas</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-1">
                Serviços de assistência técnica
              </h2>
              <p className="text-sm text-slate-600 mt-2 max-w-2xl">
                Todas as 11 áreas de reparação, manutenção e instalação organizadas numa única página de serviços.
              </p>
            </div>
            <Link
              to="/servicos"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:text-[#0B1F3A] whitespace-nowrap"
            >
              Ver todos os serviços
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {homeServiceCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/servicos#${cat.id}`}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#123E68] transition-colors flex flex-col"
              >
                <SkeletonImage
                  wrapperClassName={`aspect-[16/10] ${
                    cat.imageFit === 'contain' ? 'bg-[#082B64]/5 p-1' : 'bg-[#0B1F3A]'
                  }`}
                  src={cat.imageUrl}
                  fallbackSrc={DEFAULT_SITE_SETTINGS.aboutImageUrl}
                  fallbackTitle={cat.shortTitle}
                  smartFit={cat.imageFit !== 'contain'}
                  alt={cat.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full ${
                    cat.imageFit === 'contain'
                      ? 'object-contain'
                      : 'object-cover group-hover:scale-[1.02] transition-transform duration-200'
                  }`}
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono font-semibold text-[#123E68] tabular-nums">
                      {cat.number} · {cat.groupLabel}
                    </span>
                    <h3 className="text-base font-bold text-[#0B1F3A] group-hover:text-[#123E68] leading-snug">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68]">
                    Ver detalhes e pedir assistência <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="pt-10 border-t border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <h3 className="text-lg font-bold text-[#0B1F3A]">
              Filtrar por tipo de assistência
            </h3>
            <Link
              to="/servicos"
              className="text-xs font-semibold text-[#123E68] hover:underline whitespace-nowrap"
            >
              Abrir página completa de serviços →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {([
              {
                area: 'domestica',
                code: 'A',
                label: 'Assistência doméstica',
                summary: 'Televisores, máquinas de lavar e secar, fornos, micro-ondas, fritadeiras, exaustores e aspiradores.',
                image: resolveCategoryImage('domesticos', EQUIPMENT_CATEGORIES[0].imageUrl, settings),
                fallback: getCategoryFallbackImage('domesticos'),
              },
              {
                area: 'comercial',
                code: 'B',
                label: 'Assistência comercial',
                summary: 'Máquinas de café, computadores, impressoras térmicas, balanças electrónicas, terminais POS e UPS.',
                image: resolveCategoryImage('eletronica-informatica', EQUIPMENT_CATEGORIES[2].imageUrl, settings),
                fallback: getCategoryFallbackImage('eletronica-informatica'),
              },
              {
                area: 'industrial',
                code: 'C',
                label: 'Assistência industrial',
                summary: 'Equipamentos electrónicos, lavandaria industrial, ginásios, manutenção preventiva e correctiva.',
                image: resolveCategoryImage('comerciais-industriais', EQUIPMENT_CATEGORIES[1].imageUrl, settings),
                fallback: getCategoryFallbackImage('comerciais-industriais'),
              },
              {
                area: 'instalacoes',
                code: 'D',
                label: 'Instalações',
                summary: 'Instalações eléctricas, quadros de protecção, montagem e configuração de equipamentos.',
                image: DEFAULT_SITE_SETTINGS.aboutImageUrl,
                fallback: DEFAULT_SITE_SETTINGS.aboutImageUrl,
              },
            ] as const).map((pillar) => (
              <Link
                key={pillar.area}
                to={resolveLegacyServiceRedirectUrl(pillar.area)}
                className="group rounded-2xl overflow-hidden border border-slate-200 bg-white hover:border-[#123E68] transition-colors flex flex-col"
              >
                <SkeletonImage
                  wrapperClassName="aspect-[4/3] bg-[#0B1F3A]"
                  src={pillar.image}
                  fallbackSrc={pillar.fallback}
                  fallbackTitle={pillar.label}
                  smartFit
                  alt={pillar.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-mono font-semibold text-[#123E68]">
                      Categoria {pillar.code}
                    </p>
                    <h4 className="text-base font-bold text-[#0B1F3A] mt-0.5">{pillar.label}</h4>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{pillar.summary}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#123E68]">
                    Ver categoria <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Secção 4 — Promoções & Campanhas (anúncios para o site e redes sociais) */}
      <PromotionsSection />

      {/* Secção 5 — Diferenciais */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#123E68]">Compromisso operacional</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-1">
            Porque clientes particulares e empresas confiam na Ama Tec
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {differentials.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#123E68] shrink-0" />
                <h3 className="text-base font-bold text-[#0B1F3A]">{item.title}</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Secção 6 — Como funciona */}
      <section className="bg-[#0B1F3A] text-white py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#F2B84B]">Fluxo integrado ao ERP</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                Como funciona o atendimento da Ama Tec
              </h2>
            </div>
            <Link
              to="/como-funciona"
              className="text-sm font-semibold text-[#F2B84B] hover:underline whitespace-nowrap"
            >
              Ver detalhes do processo
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {howItWorks.map((step, index) => (
              <div
                key={step}
                className="rounded-xl bg-[#123E68]/70 border border-white/10 p-5"
              >
                <p className="text-xs font-mono text-[#F2B84B] tabular-nums">
                  {String(index + 1).padStart(2, '0')}.
                </p>
                <p className="text-sm font-semibold text-white mt-2 leading-snug">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Secção 7 — Provas sociais (Intervenções técnicas documentadas sem dados fictícios) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#123E68]">Registo técnico documentado</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-1">
              Intervenções e resultados documentados
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Exemplos técnicos sem exposição de dados pessoais ou identificadores privados de clientes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            <Link to="/portfolio" className="text-[#123E68] hover:underline">
              Ver portfólio
            </Link>
            <Link
              to="/portfolio?aba=videos"
              className="inline-flex items-center gap-1.5 text-[#123E68] hover:underline"
            >
              <SocialBrandIcon platform="YouTube" className="w-4 h-4 shrink-0" />
              <span>Vídeos & YouTube</span>
            </Link>
            <Link to="/resultados" className="text-[#123E68] hover:underline">
              Ver resultados
            </Link>
          </div>
        </div>

        {!portfolioLoaded ? (
          <PortfolioCardsSkeleton count={3} />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portfolioShowcase.map((item) => (
            <div
              key={item.id || item.equipmentName}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
            >
              <SkeletonImage
                wrapperClassName="aspect-[4/3] bg-slate-100"
                src={item.imageUrl}
                alt={item.equipmentName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="p-5 space-y-2.5 flex-1">
                <p className="text-xs text-slate-500">
                  {item.brand} · {item.serviceDate}
                </p>
                <h3 className="text-base font-bold text-[#0B1F3A]">{item.equipmentName}</h3>
                <p className="text-sm text-slate-600">{item.problemIdentified}</p>
                <p className="text-xs text-[#123E68] font-medium pt-1">{item.resultSummary}</p>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>

      {/* Secção 8 — Contacto e localização */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#123E68]">Atendimento em Luanda</p>
                <h2 className="text-2xl font-bold text-[#0B1F3A] mt-1">Contacto e localização</h2>
              </div>

              <div className="space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#123E68] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">Morada</p>
                    <p>{settings.address || AMA_TEC_INFO.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#123E68] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">WhatsApp & Telefone</p>
                    <p className="tabular-nums">Principal: {settings.whatsappNumber}</p>
                    <p className="tabular-nums">Secundário: {settings.phoneSecondary}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#123E68] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">Email</p>
                    <a href={`mailto:${settings.email}`} className="text-[#123E68] hover:underline">
                      {settings.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#123E68] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">Horário de atendimento</p>
                    <p>{settings.businessHoursWeekdays}</p>
                    <p>{settings.businessHoursSaturday}</p>
                    {settings.businessHoursSunday && <p>{settings.businessHoursSunday}</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', '/')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors"
              >
                <SocialBrandIcon platform="WhatsApp" tone="current" className="w-4 h-4 shrink-0" />
                <span>Falar no WhatsApp</span>
              </a>
              <Link
                to="/contactos"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50"
              >
                Página de contactos
              </Link>
              <Link
                to="/contactos?aba=mapa"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-[#123E68] text-xs font-semibold hover:bg-slate-50"
              >
                Aba Google Maps
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <LocationMap />
          </div>
        </div>
      </section>

      {/* Secção 9 — Chamada para acção */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-8">
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {settings.ctaTitle || DEFAULT_SITE_SETTINGS.ctaTitle}
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-2">
              {settings.ctaSubtitle || DEFAULT_SITE_SETTINGS.ctaSubtitle} Não cobramos deslocação em Luanda.
            </p>
          </div>
          <Link
            to="/agendamento"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e] transition-colors whitespace-nowrap shrink-0"
          >
            Agendar assistência
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
