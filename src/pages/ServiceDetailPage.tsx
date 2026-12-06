import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  MessageCircle,
  Phone,
  Share2,
  Video,
  Youtube,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { PortfolioCardsSkeleton, SkeletonImage } from '../components/Skeleton';
import { VideoGalleryCard, getConnectedSocialChannels } from '../components/VideoCardPlayer';
import { DEFAULT_PORTFOLIO_ITEMS } from '../data/defaultContent';
import { EQUIPMENT_CATALOG } from '../data/catalog';
import { findServiceBySlug, SERVICES_CATALOG } from '../data/services';
import { useAppContext } from '../context/AppContext';
import { subscribePublicPortfolio, subscribePublicVideoGallery } from '../lib/erpService';
import { resolveServiceBannerImage, safeExternalHref } from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { PortfolioItemRecord, VideoGalleryItemRecord } from '../types/erp';

const PORTFOLIO_SWR_KEY = 'public_portfolio_all';
const VIDEO_GALLERY_SWR_KEY = 'public_video_gallery_all';

type ServiceTabKey = 'visao-geral' | 'imagens' | 'videos';

function normalizeTabParam(raw: string | null): ServiceTabKey {
  if (raw === 'imagens' || raw === 'fotos' || raw === 'images') return 'imagens';
  if (raw === 'videos') return 'videos';
  return 'visao-geral';
}

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings, trackEvent } = useAppContext();
  const service = findServiceBySlug(slug);

  const [activeTab, setActiveTab] = useState<ServiceTabKey>(() =>
    normalizeTabParam(searchParams.get('aba') || searchParams.get('tab'))
  );
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [bannerLoadFailed, setBannerLoadFailed] = useState(false);

  const [portfolioItems, setPortfolioItems] = useState<PortfolioItemRecord[]>(() => {
    return readSwrCache<PortfolioItemRecord[]>(PORTFOLIO_SWR_KEY) || DEFAULT_PORTFOLIO_ITEMS;
  });
  const [portfolioLoaded, setPortfolioLoaded] = useState(() =>
    Boolean(readSwrCache<PortfolioItemRecord[]>(PORTFOLIO_SWR_KEY))
  );

  const [videoItems, setVideoItems] = useState<VideoGalleryItemRecord[]>(() => {
    return readSwrCache<VideoGalleryItemRecord[]>(VIDEO_GALLERY_SWR_KEY) || [];
  });
  const [videosLoaded, setVideosLoaded] = useState(() =>
    Boolean(readSwrCache<VideoGalleryItemRecord[]>(VIDEO_GALLERY_SWR_KEY))
  );

  useEffect(() => {
    setActiveTab(normalizeTabParam(searchParams.get('aba') || searchParams.get('tab')));
  }, [searchParams]);

  useEffect(() => {
    setPlayingVideoId(null);
    setBannerLoadFailed(false);
  }, [slug]);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setPortfolioLoaded(true);
      setVideosLoaded(true);
    }, 1200);

    const unsubPortfolio = subscribePublicPortfolio((remote) => {
      if (remote.length > 0) {
        setPortfolioItems(remote);
        writeSwrCache(PORTFOLIO_SWR_KEY, remote);
      }
      setPortfolioLoaded(true);
    });

    const unsubVideos = subscribePublicVideoGallery((remote) => {
      setVideoItems(remote);
      writeSwrCache(VIDEO_GALLERY_SWR_KEY, remote);
      setVideosLoaded(true);
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubPortfolio();
      unsubVideos();
    };
  }, []);

  const switchTab = (next: ServiceTabKey) => {
    setActiveTab(next);
    setPlayingVideoId(null);
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'visao-geral') {
      nextParams.delete('aba');
      nextParams.delete('tab');
    } else {
      nextParams.set('aba', next);
      nextParams.delete('tab');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const socialChannels = useMemo(() => getConnectedSocialChannels(settings), [settings]);

  const { matchedPhotos, otherPhotos } = useMemo(() => {
    if (!service) return { matchedPhotos: [], otherPhotos: [] };
    const matched: PortfolioItemRecord[] = [];
    const others: PortfolioItemRecord[] = [];
    const keywords = service.matchKeywords.map((k) => k.toLowerCase());

    for (const item of portfolioItems) {
      if (item.serviceSlug === service.slug) {
        matched.push(item);
      } else if (!item.serviceSlug) {
        const haystack = [
          item.equipmentName,
          item.brand || '',
          item.problemIdentified,
          item.interventionExecuted,
          item.resultSummary,
        ]
          .join(' ')
          .toLowerCase();
        if (keywords.some((kw) => haystack.includes(kw))) {
          matched.push(item);
        } else {
          others.push(item);
        }
      } else {
        others.push(item);
      }
    }

    return { matchedPhotos: matched, otherPhotos: others };
  }, [portfolioItems, service]);

  const { matchedVideos, otherVideos } = useMemo(() => {
    if (!service) return { matchedVideos: [], otherVideos: [] };
    const matched: VideoGalleryItemRecord[] = [];
    const others: VideoGalleryItemRecord[] = [];

    for (const vid of videoItems) {
      if (vid.serviceSlug === service.slug) {
        matched.push(vid);
      } else if (!vid.serviceSlug && service.defaultVideoCategories.includes(vid.category)) {
        matched.push(vid);
      } else {
        others.push(vid);
      }
    }

    return { matchedVideos: matched, otherVideos: others };
  }, [videoItems, service]);

  if (!service) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Serviço não encontrado</h1>
        <p className="text-slate-600 mt-2">Seleccione um dos serviços disponíveis no nosso catálogo.</p>
        <Link
          to="/servicos"
          className="mt-6 inline-block px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
        >
          Ver todos os serviços
        </Link>
      </div>
    );
  }

  const bannerImageUrl = resolveServiceBannerImage(service, settings);
  const relatedEquipments = EQUIPMENT_CATALOG.filter((eq) =>
    service.relatedEquipmentSlugs.includes(eq.slug)
  );
  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Olá Ama Tec, gostaria de obter informações sobre o serviço: ${service.title}.`
  )}`;
  const bookingUrl = `/agendamento?servico=${encodeURIComponent(service.slug)}`;

  return (
    <>
      <SEOHead
        title={service.seoTitle}
        description={service.seoDescription}
        path={`/servicos/${service.slug}`}
      />

      {/* Banner Principal do Serviço */}
      <section className="relative overflow-hidden bg-[#0B1F3A] text-white py-12 sm:py-14">
        {!bannerLoadFailed && (
          <img
            src={bannerImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBannerLoadFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1F3A] via-[#0B1F3A]/90 to-[#0B1F3A]/75"
        />

        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-3">
              <Link to="/" className="hover:text-white">Início</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link to="/servicos" className="hover:text-white">Serviços</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[#F2B84B]">{service.title}</span>
            </div>
            <p className="text-xs font-mono font-semibold text-[#F2B84B] tabular-nums mb-1.5">
              Serviço {service.number} · Ama Tec Luanda
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{service.title}</h1>
            <p className="text-slate-200 mt-3 max-w-2xl leading-relaxed">{service.intro}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={bookingUrl}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e]"
              >
                Agendar este serviço
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', `/servicos/${service.slug}`)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#123E68] text-white text-sm font-semibold hover:bg-[#184c7e] border border-white/15"
              >
                <MessageCircle className="w-4 h-4" />
                Falar com um técnico
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl aspect-[16/10] bg-[#123E68]">
              {!bannerLoadFailed ? (
                <img
                  src={bannerImageUrl}
                  alt={`Banner principal do serviço: ${service.title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setBannerLoadFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#123E68] to-[#0B1F3A]">
                  <Layers className="w-8 h-8 text-[#F2B84B] mb-2" />
                  <p className="text-sm font-bold text-white">{service.title}</p>
                  <p className="text-xs text-slate-300 mt-1">Assistência Técnica Especializada</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1F3A] via-[#0B1F3A]/75 to-transparent pt-8 p-4">
                <p className="text-xs font-semibold text-[#F2B84B]">{service.shortTitle}</p>
                <p className="text-xs text-slate-100 mt-0.5 line-clamp-1">
                  {service.coveredEquipments.slice(0, 2).join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Navegação em Abas do Serviço */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div
            role="tablist"
            aria-label={`Secções do serviço ${service.title}`}
            className="inline-flex flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'visao-geral'}
              onClick={() => switchTab('visao-geral')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'visao-geral'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Visão Geral
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'imagens'}
              onClick={() => switchTab('imagens')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'imagens'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Imagens de Serviços Feitos ({matchedPhotos.length > 0 ? matchedPhotos.length : portfolioItems.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'videos'}
              onClick={() => switchTab('videos')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'videos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              Vídeos · YouTube & Redes Sociais ({matchedVideos.length > 0 ? matchedVideos.length : videoItems.length})
            </button>
          </div>

          {safeExternalHref(settings.youtubeUrl) && (
            <a
              href={safeExternalHref(settings.youtubeUrl)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 whitespace-nowrap w-fit"
            >
              <Youtube className="w-4 h-4" />
              Canal YouTube Ama Tec
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          {activeTab === 'visao-geral' && (
            <>
              {/* Atalhos para Imagens e Vídeos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => switchTab('imagens')}
                  className="text-left bg-white border border-slate-200 hover:border-[#123E68] rounded-2xl p-5 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#F5F8FB] border border-slate-200 text-[#123E68] flex items-center justify-center shrink-0">
                      <ImageIcon className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0B1F3A]">Imagens de serviços feitos</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Veja intervenções reais documentadas antes e depois.
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#123E68] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('videos')}
                  className="text-left bg-white border border-slate-200 hover:border-[#123E68] rounded-2xl p-5 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
                      <Youtube className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0B1F3A]">Vídeos & Redes Sociais</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Demonstrações no YouTube e canais oficiais Ama Tec.
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#123E68] shrink-0" />
                </button>
              </div>

              {/* 1 & 2. Introdução e Descrição */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-[#0B1F3A]">Descrição do serviço</h2>
                <p className="text-slate-600 leading-relaxed">{service.description}</p>
              </div>

              {/* 3. Equipamentos abrangidos & 4. Problemas técnicos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">Equipamentos abrangidos</h2>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {service.coveredEquipments.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">Problemas técnicos avaliados</h2>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {service.evaluatedProblems.map((prob) => (
                      <li key={prob} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                        <span>{prob}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 5. Processo de atendimento */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-[#0B1F3A]">Processo de atendimento</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {service.processSteps.map((step, i) => (
                    <div key={step} className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200">
                      <p className="text-xs font-mono font-semibold text-[#123E68] tabular-nums">
                        Etapa {String(i + 1).padStart(2, '0')}
                      </p>
                      <p className="text-sm font-medium text-[#0B1F3A] mt-1">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Benefícios */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-[#0B1F3A]">Benefícios para o cliente</h2>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  {service.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 7. Perguntas frequentes */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-[#0B1F3A]">Perguntas frequentes</h2>
                <div className="space-y-4">
                  {service.faqs.map((faq) => (
                    <div key={faq.question} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                      <h3 className="text-sm font-bold text-[#0B1F3A]">{faq.question}</h3>
                      <p className="text-sm text-slate-600 mt-1">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 10. Links para equipamentos relacionados */}
              {relatedEquipments.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-[#0B1F3A]">Equipamentos relacionados</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {relatedEquipments.map((eq) => (
                      <Link
                        key={eq.slug}
                        to={`/equipamentos/${eq.slug}`}
                        className="bg-white border border-slate-200 rounded-xl p-4 hover:border-[#123E68] flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs text-slate-500">{eq.categoryLabel}</p>
                          <p className="text-sm font-bold text-[#0B1F3A] mt-0.5">{eq.name}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#123E68]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'imagens' && (
            <div className="space-y-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0B1F3A]">
                    Imagens de Serviços Feitos — {service.shortTitle}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Intervenções reais documentadas pela equipa técnica Ama Tec com registo de avaria e resultado final.
                  </p>
                </div>
                <Link
                  to="/portfolio"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 whitespace-nowrap w-fit"
                >
                  <span>Portfólio completo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {!portfolioLoaded ? (
                <PortfolioCardsSkeleton count={2} />
              ) : portfolioItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
                  <ImageIcon className="w-10 h-10 text-[#123E68] mx-auto" />
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Registos fotográficos deste serviço em preparação
                  </h3>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    As fotografias de serviços concluídos para <strong>{service.title}</strong> publicadas no painel administrativo serão exibidas automaticamente nesta aba.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <Link
                      to={bookingUrl}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
                    >
                      Agendar avaliação técnica
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => switchTab('videos')}
                      className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                    >
                      Ver Vídeos & Redes Sociais
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {matchedPhotos.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {matchedPhotos.map((item) => (
                        <article
                          key={item.id || item.equipmentName}
                          className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                        >
                          <SkeletonImage
                            wrapperClassName="aspect-[4/3] bg-slate-100"
                            src={item.imageUrl || bannerImageUrl}
                            alt={item.equipmentName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                            <div className="space-y-3">
                              <p className="text-xs text-slate-500">
                                {item.brand || 'Ama Tec'} · <span className="tabular-nums">{item.serviceDate}</span>
                              </p>
                              <h3 className="text-lg font-bold text-[#0B1F3A]">{item.equipmentName}</h3>
                              <div className="space-y-2 text-sm text-slate-600">
                                <p>
                                  <strong className="text-[#0B1F3A]">Problema identificado:</strong>{' '}
                                  {item.problemIdentified}
                                </p>
                                <p>
                                  <strong className="text-[#0B1F3A]">Intervenção executada:</strong>{' '}
                                  {item.interventionExecuted}
                                </p>
                              </div>
                              {(item.beforeNote || item.afterNote) && (
                                <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                                    <p className="font-semibold text-slate-700">Antes</p>
                                    <p className="text-slate-600 mt-0.5">{item.beforeNote}</p>
                                  </div>
                                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                                    <p className="font-semibold text-emerald-900">Depois</p>
                                    <p className="text-emerald-800 mt-0.5">{item.afterNote}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                            <p className="pt-3 border-t border-slate-100 text-xs font-semibold text-[#123E68]">
                              Resultado: {item.resultSummary}
                            </p>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {otherPhotos.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-[#0B1F3A]">
                        {matchedPhotos.length > 0
                          ? 'Outros serviços realizados pela Ama Tec'
                          : 'Serviços realizados publicados no Portfólio'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {otherPhotos.map((item) => (
                          <article
                            key={item.id || item.equipmentName}
                            className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                          >
                            <SkeletonImage
                              wrapperClassName="aspect-[4/3] bg-slate-100"
                              src={item.imageUrl || '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg'}
                              alt={item.equipmentName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                              <div className="space-y-2">
                                <p className="text-xs text-slate-500">
                                  {item.brand || 'Ama Tec'} · <span className="tabular-nums">{item.serviceDate}</span>
                                </p>
                                <h4 className="text-base font-bold text-[#0B1F3A]">{item.equipmentName}</h4>
                                <p className="text-xs text-slate-600 leading-relaxed">{item.interventionExecuted}</p>
                              </div>
                              <p className="pt-3 border-t border-slate-100 text-xs font-semibold text-[#123E68]">
                                Resultado: {item.resultSummary}
                              </p>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {socialChannels.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-[#123E68]" />
                      Mais registos nas nossas redes sociais
                    </p>
                    <p className="text-xs text-slate-600">
                      Publicações diárias de oficina e reparações em Luanda.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {socialChannels.map((ch) => (
                      <a
                        key={ch.label}
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${ch.accent}`}
                      >
                        <span>{ch.label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'videos' && (
            <div className="space-y-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
                      <Youtube className="w-5 h-5 text-red-600 shrink-0" />
                      <span>Vídeos de {service.shortTitle} — YouTube & Redes Sociais</span>
                    </h2>
                    <p className="text-xs text-slate-600">
                      Demonstrações em bancada, testes operacionais e ligações directas ao YouTube e redes sociais oficiais da Ama Tec.
                    </p>
                  </div>
                  <Link
                    to="/portfolio?aba=videos"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 whitespace-nowrap w-fit"
                  >
                    <span>Galeria de vídeos</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {socialChannels.length > 0 ? (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    {socialChannels.map((ch) => (
                      <a
                        key={ch.label}
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${ch.accent}`}
                      >
                        <span>{ch.label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                    <span>Os links oficiais do YouTube e redes sociais são sincronizados pelo painel administrativo.</span>
                    <Link to="/contactos" className="font-semibold text-[#123E68] hover:underline">
                      Ver contactos →
                    </Link>
                  </div>
                )}
              </div>

              {!videosLoaded ? (
                <PortfolioCardsSkeleton count={2} />
              ) : videoItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <Youtube className="w-10 h-10 text-red-600 mx-auto" />
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Vídeos deste serviço ligados ao YouTube em breve
                  </h3>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    Os vídeos publicados para <strong>{service.title}</strong> no painel administrativo aparecem aqui com reprodução integrada no site e atalhos para YouTube e redes sociais.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    {safeExternalHref(settings.youtubeUrl) && (
                      <a
                        href={safeExternalHref(settings.youtubeUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                      >
                        <Youtube className="w-4 h-4" />
                        Visitar Canal YouTube
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => switchTab('imagens')}
                      className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                    >
                      Ver Imagens de Serviços Feitos
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {matchedVideos.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {matchedVideos.map((vid) => {
                        const key = vid.id || vid.youtubeId;
                        return (
                          <VideoGalleryCard
                            key={key}
                            video={vid}
                            isPlaying={playingVideoId === key}
                            onPlay={() => setPlayingVideoId(key)}
                            bookingHref={bookingUrl}
                          />
                        );
                      })}
                    </div>
                  )}

                  {otherVideos.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-[#0B1F3A]">
                        {matchedVideos.length > 0
                          ? 'Outros vídeos técnicos no canal Ama Tec'
                          : 'Vídeos técnicos publicados pela Ama Tec'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {otherVideos.map((vid) => {
                          const key = vid.id || vid.youtubeId;
                          return (
                            <VideoGalleryCard
                              key={key}
                              video={vid}
                              isPlaying={playingVideoId === key}
                              onPlay={() => setPlayingVideoId(key)}
                              bookingHref={bookingUrl}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* 8 & 9. Sidebar Agendamento e Contactos */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-4 sticky top-24">
            <h3 className="text-lg font-bold">Solicitar atendimento</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              O seu pedido entra directamente no ERP Ama Tec para confirmação de data e atribuição de técnico.
            </p>
            <Link
              to={bookingUrl}
              className="block w-full text-center px-4 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e]"
            >
              Agendar avaliação técnica
            </Link>
            <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-slate-300">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#F2B84B]" />
                <span className="tabular-nums">{settings.whatsappNumber}</span>
              </p>
              <p>{settings.email}</p>
            </div>
            <div className="pt-4 border-t border-white/15 space-y-1.5">
              <p className="text-xs font-semibold text-slate-200">Todos os outros serviços</p>
              <div className="flex flex-col gap-1.5">
                {SERVICES_CATALOG.filter((s) => s.slug !== service.slug).map((other) => (
                  <Link
                    key={other.slug}
                    to={`/servicos/${other.slug}`}
                    className="text-xs text-slate-300 hover:text-[#F2B84B] transition-colors"
                  >
                    {other.number}. {other.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
