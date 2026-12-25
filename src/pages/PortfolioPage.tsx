import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ExternalLink, Video, Share2, Image as ImageIcon, Link2 } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { PortfolioCardsSkeleton, SkeletonImage } from '../components/Skeleton';
import { VideoGalleryCard, getConnectedSocialChannels } from '../components/VideoCardPlayer';
import { SocialBrandIcon, SocialChannelLinks } from '../components/SocialBrandIcons';
import { InlineSocialProofForm } from '../components/InlineSocialProofForm';
import { SOCIAL_PROOF_PLATFORMS, SocialProofCard } from '../components/SocialProofCard';
import { DEFAULT_PORTFOLIO_ITEMS } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import {
  subscribePublicPortfolio,
  subscribePublicSocialProof,
  subscribePublicVideoGallery,
} from '../lib/erpService';
import { safeExternalHref } from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type {
  PortfolioItemRecord,
  SocialProofItemRecord,
  SocialProofPlatform,
  VideoGalleryItemRecord,
} from '../types/erp';

const PORTFOLIO_SWR_KEY = 'public_portfolio_all';
const VIDEO_GALLERY_SWR_KEY = 'public_video_gallery_all';
const SOCIAL_PROOF_SWR_KEY = 'public_social_proof_all';

type PortfolioTabKey = 'photos' | 'videos' | 'social_proof';

function normalizePortfolioTab(raw: string | null): PortfolioTabKey {
  if (raw === 'videos') return 'videos';
  if (raw === 'prova-social' || raw === 'prova_social' || raw === 'social') return 'social_proof';
  return 'photos';
}

export function PortfolioPage() {
  const { settings } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = normalizePortfolioTab(searchParams.get('aba') || searchParams.get('tab'));

  const [activeTab, setActiveTab] = useState<PortfolioTabKey>(initialTab);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [proofPlatformFilter, setProofPlatformFilter] = useState<SocialProofPlatform | 'todos'>('todos');

  const [items, setItems] = useState<PortfolioItemRecord[]>(() => {
    return readSwrCache<PortfolioItemRecord[]>(PORTFOLIO_SWR_KEY) || DEFAULT_PORTFOLIO_ITEMS;
  });
  const [loaded, setLoaded] = useState(() =>
    Boolean(readSwrCache<PortfolioItemRecord[]>(PORTFOLIO_SWR_KEY))
  );

  const [videos, setVideos] = useState<VideoGalleryItemRecord[]>(() => {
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
    const qTab = searchParams.get('aba') || searchParams.get('tab');
    if (qTab) {
      setActiveTab(normalizePortfolioTab(qTab));
    }
  }, [searchParams]);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setLoaded(true);
      setVideosLoaded(true);
      setSocialProofLoaded(true);
    }, 1200);

    const unsubPortfolio = subscribePublicPortfolio((remote) => {
      if (remote.length > 0) {
        setItems(remote);
        writeSwrCache(PORTFOLIO_SWR_KEY, remote);
      }
      setLoaded(true);
    });

    const unsubVideos = subscribePublicVideoGallery((remote) => {
      setVideos(remote);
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

  const switchTab = (next: PortfolioTabKey) => {
    setActiveTab(next);
    setPlayingVideoId(null);
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'videos') {
      nextParams.set('aba', 'videos');
      nextParams.delete('tab');
    } else if (next === 'social_proof') {
      nextParams.set('aba', 'prova-social');
      nextParams.delete('tab');
    } else {
      nextParams.delete('aba');
      nextParams.delete('tab');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const socialChannels = useMemo(() => getConnectedSocialChannels(settings), [settings]);

  const filteredSocialProof = useMemo(() => {
    if (proofPlatformFilter === 'todos') return socialProofItems;
    return socialProofItems.filter((item) => item.platform === proofPlatformFilter);
  }, [socialProofItems, proofPlatformFilter]);

  return (
    <>
      <SEOHead
        title="Galeria, Portfólio & Vídeos | Ama Tec Luanda"
        description="Explore intervenções técnicas documentadas em fotografia e vídeos do YouTube e redes sociais oficiais da Ama Tec em Luanda."
        path="/portfolio"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Galeria Técnica · Fotos, YouTube & Redes Sociais
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Portfólio & Galeria de Vídeos
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Exemplos autorizados de intervenções técnicas e demonstrações em vídeo ligadas ao canal YouTube e redes sociais oficiais da Ama Tec, sem exposição de dados privados de clientes.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Separadores da Galeria"
            className="inline-flex flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'photos'}
              onClick={() => switchTab('photos')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'photos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Fotografias & Trabalhos ({items.length})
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
              Vídeos — YouTube & Redes Sociais ({videos.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'social_proof'}
              onClick={() => switchTab('social_proof')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'social_proof'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Prova Social · Redes ({socialProofItems.length})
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
              <span>Subscrever Canal YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {activeTab === 'photos' && (
          <>
            {!loaded ? (
              <PortfolioCardsSkeleton count={3} />
            ) : items.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">Os primeiros trabalhos documentados serão publicados em breve.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((item) => (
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
                    <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-3">
                        <p className="text-xs text-slate-500">
                          {item.brand || 'Ama Tec'} · {item.serviceDate}
                        </p>
                        <h2 className="text-lg font-bold text-[#0B1F3A]">{item.equipmentName}</h2>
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
          </>
        )}

        {activeTab === 'videos' && (
          <div className="space-y-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-[#123E68]" />
                  Canais Ligados — YouTube & Redes Sociais Ama Tec
                </h2>
                <p className="text-xs text-slate-600">
                  Acompanhe reparações em bancada, dicas de manutenção e demonstrações técnicas nos canais oficiais da empresa.
                </p>
              </div>
              {socialChannels.length > 0 ? (
                <SocialChannelLinks channels={socialChannels} compact />
              ) : (
                <Link
                  to="/contactos"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 w-fit whitespace-nowrap"
                >
                  Contactar equipa Ama Tec
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {!videosLoaded ? (
              <PortfolioCardsSkeleton count={3} />
            ) : videos.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <SocialBrandIcon platform="YouTube" className="w-10 h-10 mx-auto" />
                <h3 className="text-lg font-bold text-[#0B1F3A]">
                  Galeria de Vídeos pronta a receber publicações
                </h3>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  Os vídeos publicados pela equipa técnica através do painel administrativo aparecem aqui com reprodução integrada e ligação directa ao YouTube e redes sociais.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  {safeExternalHref(settings.youtubeUrl) && (
                    <a
                      href={safeExternalHref(settings.youtubeUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                    >
                      <SocialBrandIcon platform="YouTube" tone="current" className="w-4 h-4 shrink-0" />
                      <span>Visitar Canal no YouTube</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => switchTab('photos')}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                  >
                    Ver Fotografias & Trabalhos
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {videos.map((vid) => {
                  const key = vid.id || vid.youtubeId;
                  return (
                    <VideoGalleryCard
                      key={key}
                      video={vid}
                      isPlaying={playingVideoId === key}
                      onPlay={() => setPlayingVideoId(key)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'social_proof' && (
          <div className="space-y-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#123E68]" />
                  Prova Social & Arquivos das Redes Sociais
                </h2>
                <p className="text-xs text-slate-600 max-w-2xl">
                  Ligações directas para publicações reais, reels, avaliações e registos arquivados das redes sociais oficiais da Ama Tec.
                </p>
              </div>
              {socialChannels.length > 0 ? (
                <SocialChannelLinks channels={socialChannels} compact />
              ) : (
                <Link
                  to="/contactos"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 w-fit whitespace-nowrap"
                >
                  Ver canais de contacto
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            <InlineSocialProofForm contextLabel="Portfólio & Prova Social" />

            {socialProofItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setProofPlatformFilter('todos')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    proofPlatformFilter === 'todos'
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  Todas ({socialProofItems.length})
                </button>
                {SOCIAL_PROOF_PLATFORMS.map((p) => {
                  const count = socialProofItems.filter((i) => i.platform === p).length;
                  if (count === 0 && proofPlatformFilter !== p) return null;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setProofPlatformFilter(p)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        proofPlatformFilter === p
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      <SocialBrandIcon
                        platform={p}
                        tone={proofPlatformFilter === p ? 'current' : 'brand'}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                      <span>
                        {p} ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {!socialProofLoaded ? (
              <PortfolioCardsSkeleton count={3} />
            ) : filteredSocialProof.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <Link2 className="w-10 h-10 text-[#123E68] mx-auto" />
                <h3 className="text-lg font-bold text-[#0B1F3A]">
                  Links de prova social prontos a publicar
                </h3>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  Os links e capturas das redes sociais (Instagram, Facebook, TikTok, YouTube, LinkedIn, Google e WhatsApp) adicionados no painel administrativo aparecem aqui automaticamente.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => switchTab('photos')}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                  >
                    Ver Fotografias & Trabalhos
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('videos')}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                  >
                    Ver Vídeos
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSocialProof.map((item) => (
                  <SocialProofCard key={item.id || `${item.platform}-${item.title}`} item={item} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0B1F3A]">Precisa de diagnóstico semelhante?</h2>
            <p className="text-sm text-slate-600 mt-1">
              Submeta o seu equipamento para avaliação técnica pela equipa Ama Tec.
            </p>
          </div>
          <Link
            to="/agendamento"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68] whitespace-nowrap"
          >
            Agendar avaliação
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
