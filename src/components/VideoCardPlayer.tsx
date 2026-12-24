import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Play } from 'lucide-react';
import { SocialBrandIcon } from './SocialBrandIcons';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  safeExternalHref,
} from '../lib/mediaHelpers';
import type { SiteSettingsRecord, VideoGalleryItemRecord } from '../types/erp';

export interface ConnectedSocialChannel {
  label: string;
  platform: 'YouTube' | 'Facebook' | 'Instagram' | 'TikTok' | 'LinkedIn';
  url: string;
  accent: string;
}

export function getConnectedSocialChannels(settings: SiteSettingsRecord): ConnectedSocialChannel[] {
  const raw: Array<{
    label: string;
    platform: ConnectedSocialChannel['platform'];
    url: string | null;
    accent: string;
  }> = [
    {
      label: 'YouTube',
      platform: 'YouTube',
      url: safeExternalHref(settings.youtubeUrl),
      accent: 'bg-white border border-slate-200 text-[#0B1F3A] hover:bg-[#F5F8FB] hover:border-slate-300',
    },
    {
      label: 'Facebook',
      platform: 'Facebook',
      url: safeExternalHref(settings.facebookUrl),
      accent: 'bg-white border border-slate-200 text-[#0B1F3A] hover:bg-[#F5F8FB] hover:border-slate-300',
    },
    {
      label: 'Instagram',
      platform: 'Instagram',
      url: safeExternalHref(settings.instagramUrl),
      accent: 'bg-white border border-slate-200 text-[#0B1F3A] hover:bg-[#F5F8FB] hover:border-slate-300',
    },
    {
      label: 'TikTok',
      platform: 'TikTok',
      url: safeExternalHref(settings.tiktokUrl),
      accent: 'bg-white border border-slate-200 text-[#0B1F3A] hover:bg-[#F5F8FB] hover:border-slate-300',
    },
    {
      label: 'LinkedIn',
      platform: 'LinkedIn',
      url: safeExternalHref(settings.linkedinUrl),
      accent: 'bg-white border border-slate-200 text-[#0B1F3A] hover:bg-[#F5F8FB] hover:border-slate-300',
    },
  ];
  return raw.filter((c): c is ConnectedSocialChannel => Boolean(c.url));
}

export function VideoThumbnailPreview({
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
          <SocialBrandIcon platform="YouTube" className="w-10 h-10 shrink-0" />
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

export function VideoGalleryCard({
  video,
  isPlaying,
  onPlay,
  bookingHref = '/agendamento',
}: {
  video: VideoGalleryItemRecord;
  isPlaying: boolean;
  onPlay: () => void;
  bookingHref?: string;
}) {
  const safeSocialPost = safeExternalHref(video.socialPostUrl);

  return (
    <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
      <VideoThumbnailPreview video={video} isPlaying={isPlaying} onPlay={onPlay} />
      <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <p className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
            <span>{video.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#0B1F3A]">
              <SocialBrandIcon platform={video.socialPlatform} className="w-3.5 h-3.5 shrink-0" />
              <span>{video.socialPlatform}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{video.publishedDate}</span>
          </p>
          <h3 className="text-base font-bold text-[#0B1F3A]">{video.title}</h3>
          {video.description && (
            <p className="text-sm text-slate-600 leading-relaxed">{video.description}</p>
          )}
        </div>
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs font-semibold">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={getYouTubeWatchUrl(video.youtubeId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#0B1F3A] hover:text-red-700 transition-colors whitespace-nowrap"
            >
              <SocialBrandIcon platform="YouTube" className="w-4 h-4 shrink-0" />
              <span>YouTube</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            {safeSocialPost && (
              <a
                href={safeSocialPost}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#0B1F3A] hover:text-[#123E68] transition-colors whitespace-nowrap"
              >
                <SocialBrandIcon platform={video.socialPlatform} className="w-4 h-4 shrink-0" />
                <span>{video.socialPlatform}</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            )}
          </div>
          <Link to={bookingHref} className="text-[#123E68] hover:underline whitespace-nowrap">
            Agendar avaliação
          </Link>
        </div>
      </div>
    </article>
  );
}
