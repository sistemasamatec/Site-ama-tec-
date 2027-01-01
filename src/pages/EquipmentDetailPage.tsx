import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Layers,
  Link2,
  Phone,
  Share2,
  Video,
  Wrench,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { PortfolioCardsSkeleton, SkeletonImage } from '../components/Skeleton';
import { VideoGalleryCard, getConnectedSocialChannels } from '../components/VideoCardPlayer';
import { SocialBrandIcon, SocialChannelLinks } from '../components/SocialBrandIcons';
import { InlineCompletedPhotoForm } from '../components/InlineCompletedPhotoForm';
import { InlineSocialProofForm } from '../components/InlineSocialProofForm';
import { SocialProofCard } from '../components/SocialProofCard';
import { DEFAULT_PORTFOLIO_ITEMS } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import {
  subscribePublicPortfolio,
  subscribePublicSocialProof,
  subscribePublicVideoGallery,
} from '../lib/erpService';
import {
  getCategoryFallbackImage,
  getServiceFallbackImage,
  resolveEquipmentImage,
  resolveServiceBannerImage,
  safeExternalHref,
} from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type {
  PortfolioItemRecord,
  SocialProofItemRecord,
  VideoGalleryItemRecord,
} from '../types/erp';

const PORTFOLIO_SWR_KEY = 'public_portfolio_all';
const VIDEO_GALLERY_SWR_KEY = 'public_video_gallery_all';
const SOCIAL_PROOF_SWR_KEY = 'public_social_proof_all';

type EquipmentTabKey = 'visao-geral' | 'imagens' | 'videos' | 'prova-social';

function normalizeTabParam(raw: string | null): EquipmentTabKey {
  if (raw === 'imagens' || raw === 'fotos' || raw === 'images') return 'imagens';
  if (raw === 'videos') return 'videos';
  if (raw === 'prova-social' || raw === 'prova_social' || raw === 'social') return 'prova-social';
  return 'visao-geral';
}

export function EquipmentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings, services, equipments, trackEvent } = useAppContext();

  const equipment = useMemo(() => equipments.find((e) => e.slug === slug), [equipments, slug]);

  const [activeTab, setActiveTab] = useState<EquipmentTabKey>(() =>
    normalizeTabParam(searchParams.get('aba') || searchParams.get('tab'))
  );
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);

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

  const [socialProofItems, setSocialProofItems] = useState<SocialProofItemRecord[]>(() => {
    return readSwrCache<SocialProofItemRecord[]>(SOCIAL_PROOF_SWR_KEY) || [];
  });
  const [socialProofLoaded, setSocialProofLoaded] = useState(() =>
    Boolean(readSwrCache<SocialProofItemRecord[]>(SOCIAL_PROOF_SWR_KEY))
  );

  useEffect(() => {
    setActiveTab(normalizeTabParam(searchParams.get('aba') || searchParams.get('tab')));
  }, [searchParams]);

  useEffect(() => {
    setPlayingVideoId(null);
  }, [slug]);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setPortfolioLoaded(true);
      setVideosLoaded(true);
      setSocialProofLoaded(true);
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

    const unsubSocialProof = subscribePublicSocialProof((remote) => {
      setSocialProofItems(remote);
      writeSwrCache(SOCIAL_PROOF_SWR_KEY, remote);
      setSocialProofLoaded(true);
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubPortfolio();
      unsubVideos();
      unsubSocialProof();
    };
  }, []);

  const switchTab = (next: EquipmentTabKey) => {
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

  const directServices = useMemo(() => {
    if (!equipment) return [];
    const linked = services.filter(
      (svc) =>
        (equipment.serviceSlugs || []).includes(svc.slug) ||
        svc.relatedEquipmentSlugs.includes(equipment.slug)
    );
    if (linked.length > 0) return linked;
    return services.filter((svc) =>
      equipment.categoryId === 'domesticos'
        ? ['reparacao-electrodomesticos', 'manutencao-correctiva', 'instalacao-equipamentos'].includes(svc.slug)
        : equipment.categoryId === 'comerciais-industriais'
          ? ['assistencia-industrial', 'assistencia-comercial', 'manutencao-preventiva'].includes(svc.slug)
          : ['assistencia-eletronica', 'reparacao-placas', 'informatica-comercial'].includes(svc.slug)
    );
  }, [equipment, services]);

  const directServiceSlugSet = useMemo(
    () => new Set(directServices.map((s) => s.slug)),
    [directServices]
  );

  const { matchedPhotos, otherPhotos } = useMemo(() => {
    if (!equipment) return { matchedPhotos: [], otherPhotos: [] };
    const matched: PortfolioItemRecord[] = [];
    const others: PortfolioItemRecord[] = [];
    const nameTokens = equipment.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/\s+/)
      .filter((t) => t.length >= 4);

    for (const item of portfolioItems) {
      if (item.equipmentSlug === equipment.slug) {
        matched.push(item);
      } else if (item.serviceSlug && directServiceSlugSet.has(item.serviceSlug)) {
        matched.push(item);
      } else if (!item.equipmentSlug) {
        const hay = `${item.equipmentName} ${item.problemIdentified} ${item.interventionExecuted}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (nameTokens.some((tok) => hay.includes(tok))) {
          matched.push(item);
        } else {
          others.push(item);
        }
      } else {
        others.push(item);
      }
    }

    return { matchedPhotos: matched, otherPhotos: others };
  }, [portfolioItems, equipment, directServiceSlugSet]);

  const { matchedVideos, otherVideos } = useMemo(() => {
    if (!equipment) return { matchedVideos: [], otherVideos: [] };
    const matched: VideoGalleryItemRecord[] = [];
    const others: VideoGalleryItemRecord[] = [];
    const defaultCats = new Set(directServices.flatMap((s) => s.defaultVideoCategories));

    for (const vid of videoItems) {
      if (vid.equipmentSlug === equipment.slug) {
        matched.push(vid);
      } else if (vid.serviceSlug && directServiceSlugSet.has(vid.serviceSlug)) {
        matched.push(vid);
      } else if (!vid.equipmentSlug && !vid.serviceSlug && defaultCats.has(vid.category)) {
        matched.push(vid);
      } else {
        others.push(vid);
      }
    }

    return { matchedVideos: matched, otherVideos: others };
  }, [videoItems, equipment, directServices, directServiceSlugSet]);

  const { matchedSocialProof, otherSocialProof } = useMemo(() => {
    if (!equipment) return { matchedSocialProof: [], otherSocialProof: [] };
    const matched: SocialProofItemRecord[] = [];
    const others: SocialProofItemRecord[] = [];

    for (const item of socialProofItems) {
      if (
        item.equipmentSlug === equipment.slug ||
        (item.serviceSlug && directServiceSlugSet.has(item.serviceSlug))
      ) {
        matched.push(item);
      } else {
        others.push(item);
      }
    }

    return { matchedSocialProof: matched, otherSocialProof: others };
  }, [socialProofItems, equipment, directServiceSlugSet]);

  if (!equipment) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Equipamento não encontrado</h1>
        <p className="text-slate-600 mt-2">
          Consulte o catálogo completo de equipamentos assistidos pela Ama Tec.
        </p>
        <Link
          to="/servicos"
          className="mt-6 inline-block px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
        >
          Voltar aos serviços
        </Link>
      </div>
    );
  }

  const serviceSlugSet = new Set(services.map((s) => s.slug));
  const siblings = equipments
    .filter(
      (e) =>
        e.categoryId === equipment.categoryId &&
        e.slug !== equipment.slug &&
        !serviceSlugSet.has(e.slug)
    )
    .slice(0, 6);

  const bannerImageUrl = resolveEquipmentImage(equipment, settings);
  const bookingUrl = `/agendamento?equipamento=${encodeURIComponent(equipment.slug)}`;
  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Olá Ama Tec, gostaria de solicitar assistência técnica para: ${equipment.name}.`
  )}`;

  return (
    <>
      <SEOHead
        title={equipment.seoTitle}
        description={equipment.seoDescription}
        path={`/servicos/${equipment.slug}`}
      />

      {/* Banner Principal do Equipamento */}
      <section className="bg-gradient-to-br from-[#0B1F3A] via-[#0F2A4D] to-[#0B1F3A] text-white py-12 sm:py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-3">
              <Link to="/" className="hover:text-white">Início</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link to="/servicos" className="hover:text-white">Serviços</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[#F2B84B]">{equipment.name}</span>
            </div>
            <p className="text-xs font-semibold text-[#F2B84B] mb-1.5">
              {equipment.categoryLabel} · Especialidade Ama Tec
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">{equipment.name}</h1>
            <p className="text-slate-200 mt-3 max-w-2xl leading-relaxed">
              {equipment.shortDescription}
            </p>

            {directServices.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-300">Faz parte de:</span>
                {directServices.slice(0, 3).map((svc) => (
                  <Link
                    key={svc.slug}
                    to={`/servicos/${svc.slug}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium transition-colors"
                  >
                    <Wrench className="w-3 h-3 text-[#F2B84B]" />
                    <span>{svc.shortTitle}</span>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={bookingUrl}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e]"
              >
                Solicitar reparação
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', `/servicos/${equipment.slug}`, equipment.slug)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#123E68] text-white text-sm font-semibold hover:bg-[#184c7e] border border-white/15"
              >
                <SocialBrandIcon platform="WhatsApp" tone="current" className="w-4 h-4 shrink-0" />
                <span>Consultar via WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#0B1F3A] shadow-xl">
              <SkeletonImage
                wrapperClassName="aspect-[16/10] bg-[#0B1F3A]"
                src={bannerImageUrl}
                fallbackSrc={getCategoryFallbackImage(equipment.categoryId)}
                fallbackTitle={equipment.name}
                smartFit
                alt={`Imagem de ${equipment.name}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="px-4 py-3 bg-[#123E68]/90 border-t border-white/10">
                <p className="text-xs font-semibold text-[#F2B84B]">{equipment.name}</p>
                <p className="text-xs text-slate-100 mt-0.5 line-clamp-1">
                  {equipment.coveredTypes.slice(0, 2).join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Navegação em Abas (mesmas 3 abas dos Serviços) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div
            role="tablist"
            aria-label={`Secções de ${equipment.name}`}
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
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'prova-social'}
              onClick={() => switchTab('prova-social')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'prova-social'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Prova Social ({matchedSocialProof.length > 0 ? matchedSocialProof.length : socialProofItems.length})
            </button>
          </div>

          {safeExternalHref(settings.youtubeUrl) && (
            <a
              href={safeExternalHref(settings.youtubeUrl)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 whitespace-nowrap w-fit"
            >
              <SocialBrandIcon platform="YouTube" tone="current" className="w-4 h-4 shrink-0" />
              <span>Canal YouTube Ama Tec</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          {activeTab === 'visao-geral' && (
            <>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-[#0B1F3A]">Descrição técnica</h2>
                <p className="text-slate-600 leading-relaxed">{equipment.detailedDescription}</p>
                <div className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 flex items-start gap-3">
                  <Info className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <strong>Nota técnica importante:</strong> A reparabilidade e disponibilidade de peças para uma marca ou modelo específico dependem sempre da avaliação técnica realizada pela equipa Ama Tec.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">Tipos e modelos abrangidos</h2>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {equipment.coveredTypes.map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">Problemas avaliados</h2>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {equipment.commonProblems.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-[#0B1F3A]">Serviços disponíveis para {equipment.name}</h2>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  {equipment.availableServices.map((s) => (
                    <li key={s} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {directServices.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-xl font-bold text-[#0B1F3A]">Serviços Ama Tec relacionados</h2>
                    <Link
                      to="/servicos"
                      className="text-xs font-semibold text-[#123E68] hover:underline whitespace-nowrap"
                    >
                      Ver todos os serviços
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {directServices.map((svc) => (
                      <Link
                        key={svc.slug}
                        to={`/servicos/${svc.slug}`}
                        className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#123E68] flex items-center gap-3.5 p-2.5 transition-colors"
                      >
                        <SkeletonImage
                          wrapperClassName="w-20 h-16 rounded-lg bg-[#0B1F3A] shrink-0"
                          src={resolveServiceBannerImage(svc, settings)}
                          fallbackSrc={getServiceFallbackImage(svc.slug)}
                          fallbackTitle={svc.shortTitle}
                          smartFit
                          alt={svc.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-mono text-[#123E68] tabular-nums">Serviço {svc.number}</p>
                          <p className="text-sm font-bold text-[#0B1F3A] group-hover:text-[#123E68] truncate mt-0.5">
                            {svc.title}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#123E68] shrink-0 mr-1.5" />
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
                    Imagens de Serviços Feitos — {equipment.name}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Intervenções reais documentadas pela equipa técnica Ama Tec para este equipamento e serviços associados.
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

              <InlineCompletedPhotoForm
                defaultEquipmentSlug={equipment.slug}
                defaultServiceSlug={directServices[0]?.slug || ''}
                contextLabel={equipment.name}
              />

              {!portfolioLoaded ? (
                <PortfolioCardsSkeleton count={2} />
              ) : portfolioItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
                  <ImageIcon className="w-10 h-10 text-[#123E68] mx-auto" />
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Registos fotográficos deste equipamento em preparação
                  </h3>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    As fotografias de serviços concluídos para <strong>{equipment.name}</strong> aparecerão automaticamente nesta aba.
                  </p>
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
                            wrapperClassName="aspect-[4/3] bg-[#0B1F3A]"
                            src={item.imageUrl || getCategoryFallbackImage(equipment.categoryId)}
                            fallbackSrc={getCategoryFallbackImage(equipment.categoryId)}
                            fallbackTitle={item.equipmentName}
                            smartFit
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
                              wrapperClassName="aspect-[4/3] bg-[#0B1F3A]"
                              src={item.imageUrl || '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg'}
                              fallbackSrc="/src/assets/images/portfolio_pcb_repair_1796190590033.jpg"
                              fallbackTitle={item.equipmentName}
                              smartFit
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
                  <SocialChannelLinks channels={socialChannels} compact />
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
                      <SocialBrandIcon platform="YouTube" className="w-5 h-5 shrink-0" />
                      <span>Vídeos de {equipment.name} — YouTube & Redes Sociais</span>
                    </h2>
                    <p className="text-xs text-slate-600">
                      Demonstrações em bancada, testes operacionais e ligações directas ao YouTube e redes sociais oficiais.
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

                {socialChannels.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <SocialChannelLinks channels={socialChannels} compact />
                  </div>
                )}
              </div>

              {!videosLoaded ? (
                <PortfolioCardsSkeleton count={2} />
              ) : videoItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <SocialBrandIcon platform="YouTube" className="w-10 h-10 mx-auto" />
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Vídeos deste equipamento em breve
                  </h3>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    Os vídeos publicados para <strong>{equipment.name}</strong> no painel administrativo aparecem aqui automaticamente.
                  </p>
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

          {activeTab === 'prova-social' && (
            <div className="space-y-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
                    <Link2 className="w-5 h-5 text-[#123E68]" />
                    <span>Prova Social — {equipment.name}</span>
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Links directos e capturas retiradas das redes sociais oficiais da Ama Tec para este equipamento e serviços recomendados.
                  </p>
                </div>
                <Link
                  to="/portfolio?aba=prova-social"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 whitespace-nowrap w-fit"
                >
                  <span>Toda a prova social</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <InlineSocialProofForm
                defaultEquipmentSlug={equipment.slug}
                defaultServiceSlug={directServices[0]?.slug || ''}
                contextLabel={equipment.name}
              />

              {!socialProofLoaded ? (
                <PortfolioCardsSkeleton count={2} />
              ) : socialProofItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <Link2 className="w-10 h-10 text-[#123E68] mx-auto" />
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Prova social das redes em preparação
                  </h3>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    Links de publicações, reels e avaliações para <strong>{equipment.name}</strong> publicados no painel administrativo aparecem automaticamente nesta aba.
                  </p>
                </div>
              ) : (
                <>
                  {matchedSocialProof.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {matchedSocialProof.map((item) => (
                        <SocialProofCard key={item.id || `${item.platform}-${item.title}`} item={item} />
                      ))}
                    </div>
                  )}

                  {otherSocialProof.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-[#0B1F3A]">
                        {matchedSocialProof.length > 0
                          ? 'Outras provas sociais da Ama Tec'
                          : 'Publicações e provas sociais das redes Ama Tec'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {otherSocialProof.map((item) => (
                          <SocialProofCard key={item.id || `${item.platform}-${item.title}`} item={item} />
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
                      Canais oficiais Ama Tec
                    </p>
                    <p className="text-xs text-slate-600">
                      Consulte mais registos e comentários nos nossos perfis verificados.
                    </p>
                  </div>
                  <SocialChannelLinks channels={socialChannels} compact />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar (mesmo padrão dos Serviços) */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-4 sticky top-24">
            <h3 className="text-lg font-bold">Solicitar atendimento</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              O seu pedido entra directamente no ERP Ama Tec para avaliação técnica e atribuição de técnico.
            </p>
            <Link
              to={bookingUrl}
              className="block w-full text-center px-4 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e]"
            >
              Agendar reparação
            </Link>
            <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-slate-300">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#F2B84B]" />
                <span className="tabular-nums">{settings.whatsappNumber}</span>
              </p>
              <p>{settings.email}</p>
            </div>

            {directServices.length > 0 && (
              <div className="pt-4 border-t border-white/15 space-y-1.5">
                <p className="text-xs font-semibold text-slate-200">Serviços recomendados</p>
                <div className="flex flex-col gap-1.5">
                  {directServices.map((svc) => (
                    <Link
                      key={svc.slug}
                      to={`/servicos/${svc.slug}`}
                      className="text-xs text-slate-300 hover:text-[#F2B84B] transition-colors"
                    >
                      {svc.number}. {svc.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {siblings.length > 0 && (
              <div className="pt-4 border-t border-white/15 space-y-1.5">
                <p className="text-xs font-semibold text-slate-200">Outros em {equipment.categoryLabel.replace('Equipamentos ', '')}</p>
                <div className="flex flex-col gap-1.5">
                  {siblings.map((s) => (
                    <Link
                      key={s.slug}
                      to={`/servicos/${s.slug}`}
                      className="text-xs text-slate-300 hover:text-[#F2B84B] transition-colors"
                    >
                      {s.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}
