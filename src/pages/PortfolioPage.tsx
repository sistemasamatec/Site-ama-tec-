import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ExternalLink, Play, Video, Youtube, Share2, Image as ImageIcon } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { PortfolioCardsSkeleton, SkeletonImage } from '../components/Skeleton';
import { DEFAULT_PORTFOLIO_ITEMS } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { subscribePublicPortfolio, subscribePublicVideoGallery } from '../lib/erpService';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  safeExternalHref,
} from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { PortfolioItemRecord, VideoGalleryItemRecord } from '../types/erp';

const PORTFOLIO_SWR_KEY = 'public_portfolio_all';
const VIDEO_GALLERY_SWR_KEY = 'public_video_gallery_all';

function VideoThumbnailPreview({
  video,
  isPlaying,
  onPlay,
}: {
  video: VideoGalleryItemRecord;
  isPlaying: boolean;
  onPlay: () => void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const embedUrl = getYouTubeEmbedUrl(video.youtubeId);
  const thumbUrl = getYouTubeThumbnailUrl(video.youtubeId);

  if (isPlaying && embedUrl) {
    return (
      <div className="aspect-video bg-slate-900 overflow-hidden">
        <iframe
          src={`${embedUrl}&autoplay=1`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Reproduzir vídeo: ${video.title}`}
      className="group relative aspect-video w-full bg-[#0B1F3A] overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B84B]"
    >
      {!thumbFailed && thumbUrl ? (
        <img
          src={thumbUrl}
          alt={video.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setThumbFailed(true)}
          className="w-full h-full object-cover opacity-90 group-hover:scale-[1.02] group-hover:opacity-100 transition-all duration-300"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#0B1F3A] text-slate-300 gap-2 p-4">
          <Youtube className="w-10 h-10 text-red-500" />
          <span className="text-xs font-semibold text-white text-center line-clamp-2">{video.title}</span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent flex items-center justify-center">
        <span className="w-14 h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
          <Play className="w-6 h-6 fill-current ml-0.5" />
        </span>
      </div>
    </button>
  );
}

export function PortfolioPage() {
  const { settings } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('aba') === 'videos' || searchParams.get('tab') === 'videos'
    ? 'videos'
    : 'photos';

  const [activeTab, setActiveTab] = useState<'photos' | 'videos'>(initialTab);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);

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

  useEffect(() => {
    const qTab = searchParams.get('aba') || searchParams.get('tab');
    if (qTab === 'videos') {
      setActiveTab('videos');
    } else if (qTab === 'fotos') {
      setActiveTab('photos');
    }
  }, [searchParams]);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setLoaded(true);
      setVideosLoaded(true);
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

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubPortfolio();
      unsubVideos();
    };
  }, []);

  const switchTab = (next: 'photos' | 'videos') => {
    setActiveTab(next);
    setPlayingVideoId(null);
    if (next === 'videos') {
      searchParams.set('aba', 'videos');
      searchParams.delete('tab');
    } else {
      searchParams.delete('aba');
      searchParams.delete('tab');
    }
    setSearchParams(searchParams, { replace: true });
  };

  const socialChannels = useMemo(() => {
    const raw = [
      { label: 'YouTube Oficial', url: safeExternalHref(settings.youtubeUrl), accent: 'bg-red-600 text-white hover:bg-red-700' },
      { label: 'Facebook', url: safeExternalHref(settings.facebookUrl), accent: 'bg-white border border-slate-300 text-[#0B1F3A] hover:bg-slate-50' },
      { label: 'Instagram', url: safeExternalHref(settings.instagramUrl), accent: 'bg-white border border-slate-300 text-[#0B1F3A] hover:bg-slate-50' },
      { label: 'TikTok', url: safeExternalHref(settings.tiktokUrl), accent: 'bg-white border border-slate-300 text-[#0B1F3A] hover:bg-slate-50' },
      { label: 'LinkedIn', url: safeExternalHref(settings.linkedinUrl), accent: 'bg-white border border-slate-300 text-[#0B1F3A] hover:bg-slate-50' },
    ];
    return raw.filter((c): c is { label: string; url: string; accent: string } => Boolean(c.url));
  }, [settings]);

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
          </div>

          {safeExternalHref(settings.youtubeUrl) && (
            <a
              href={safeExternalHref(settings.youtubeUrl)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 whitespace-nowrap w-fit"
            >
              <Youtube className="w-4 h-4" />
              Subscrever Canal YouTube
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
                <div className="flex flex-wrap items-center gap-2">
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
                <Youtube className="w-10 h-10 text-red-600 mx-auto" />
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
                      <Youtube className="w-4 h-4" />
                      Visitar Canal no YouTube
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
                    <article
                      key={key}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                    >
                      <VideoThumbnailPreview
                        video={vid}
                        isPlaying={playingVideoId === key}
                        onPlay={() => setPlayingVideoId(key)}
                      />
                      <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <p className="text-xs text-slate-500">
                            {vid.category} · {vid.socialPlatform} · {vid.publishedDate}
                          </p>
                          <h3 className="text-base font-bold text-[#0B1F3A]">{vid.title}</h3>
                          {vid.description && (
                            <p className="text-sm text-slate-600 leading-relaxed">{vid.description}</p>
                          )}
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs font-semibold">
                          <a
                            href={getYouTubeWatchUrl(vid.youtubeId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-red-700 hover:underline whitespace-nowrap"
                          >
                            <Youtube className="w-3.5 h-3.5" />
                            Assistir no YouTube
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <Link
                            to="/agendamento"
                            className="text-[#123E68] hover:underline whitespace-nowrap"
                          >
                            Agendar avaliação
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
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
