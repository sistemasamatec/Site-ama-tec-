import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export type SocialNetworkKey =
  | 'YouTube'
  | 'Facebook'
  | 'Instagram'
  | 'TikTok'
  | 'LinkedIn'
  | 'WhatsApp'
  | 'Telegram'
  | 'Google';

interface SocialBrandIconProps {
  platform: SocialNetworkKey;
  className?: string;
  tone?: 'brand' | 'darkSurface' | 'current';
}

export function SocialBrandIcon({
  platform,
  className = 'w-4 h-4 shrink-0',
  tone = 'brand',
}: SocialBrandIconProps) {
  switch (platform) {
    case 'YouTube': {
      const boxFill = tone === 'current' ? 'currentColor' : '#DC2626';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <rect x="2" y="5" width="20" height="14" rx="4" fill={boxFill} />
          <path d="M10 9.25L15.5 12L10 14.75V9.25Z" fill="#FFFFFF" />
        </svg>
      );
    }

    case 'Facebook': {
      const circleFill = tone === 'current' ? 'currentColor' : '#1877F2';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill={circleFill} />
          <path
            d="M13.6 20V12.7H16L16.36 9.9H13.6V8.12C13.6 7.31 13.83 6.76 14.99 6.76H16.47V4.25C16.21 4.22 15.33 4.14 14.31 4.14C12.17 4.14 10.71 5.45 10.71 7.85V9.9H8.3V12.7H10.71V20H13.6Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    }

    case 'Instagram': {
      const strokeColor =
        tone === 'current' ? 'currentColor' : tone === 'darkSurface' ? '#FB7185' : '#D62976';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            stroke={strokeColor}
            strokeWidth="2"
          />
          <circle cx="12" cy="12" r="4.2" stroke={strokeColor} strokeWidth="2" />
          <circle cx="17.3" cy="6.7" r="1.2" fill={strokeColor} />
        </svg>
      );
    }

    case 'TikTok': {
      const fillColor =
        tone === 'current' ? 'currentColor' : tone === 'darkSurface' ? '#F8FAFC' : '#0F172A';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <path
            d="M14.5 3.5V14.4C14.5 16.33 12.93 17.9 11 17.9C9.07 17.9 7.5 16.33 7.5 14.4C7.5 12.64 8.8 11.18 10.5 10.94V8.38C7.4 8.63 5 11.23 5 14.4C5 17.71 7.69 20.4 11 20.4C14.31 20.4 17 17.71 17 14.4V8.96C18.18 9.81 19.63 10.32 21.2 10.35V7.77C18.85 7.65 17 5.83 17 3.5H14.5Z"
            fill={fillColor}
          />
        </svg>
      );
    }

    case 'LinkedIn': {
      const bgFill = tone === 'current' ? 'currentColor' : '#0A66C2';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill={bgFill} />
          <circle cx="7.6" cy="8.1" r="1.3" fill="#FFFFFF" />
          <path d="M6.5 10.7H8.7V17.5H6.5V10.7Z" fill="#FFFFFF" />
          <path
            d="M10.8 10.7H12.9V11.65C13.33 11.01 14.12 10.48 15.16 10.48C16.99 10.48 17.85 11.62 17.85 13.73V17.5H15.65V14.08C15.65 13.09 15.32 12.42 14.42 12.42C13.5 12.42 13 13.06 13 14.08V17.5H10.8V10.7Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    }

    case 'WhatsApp': {
      const bgFill = tone === 'current' ? 'currentColor' : '#16A34A';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <path
            d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12C2.5 13.73 2.97 15.36 3.78 16.76L2.6 21.15L7.12 19.98C8.47 20.72 10.02 21.14 11.67 21.14H12C17.25 21.14 21.5 17.25 21.5 12C21.5 6.75 17.25 2.5 12 2.5Z"
            fill={bgFill}
          />
          <path
            d="M16.1 14.45C15.88 14.34 14.8 13.81 14.6 13.74C14.4 13.66 14.25 13.63 14.11 13.85C13.96 14.07 13.54 14.56 13.41 14.71C13.28 14.86 13.15 14.88 12.93 14.77C12.71 14.66 12 14.42 11.15 13.67C10.49 13.08 10.05 12.36 9.92 12.14C9.79 11.92 9.91 11.8 10.02 11.69C10.12 11.59 10.24 11.43 10.35 11.3C10.46 11.17 10.5 11.08 10.57 10.93C10.65 10.78 10.61 10.65 10.55 10.54C10.5 10.43 10.06 9.35 9.88 8.91C9.7 8.48 9.52 8.54 9.38 8.53H8.96C8.81 8.53 8.57 8.59 8.37 8.81C8.17 9.03 7.6 9.56 7.6 10.64C7.6 11.72 8.39 12.76 8.5 12.91C8.61 13.06 10.05 15.27 12.25 16.22C12.77 16.45 13.18 16.58 13.5 16.68C14.02 16.85 14.5 16.82 14.88 16.77C15.3 16.71 16.17 16.24 16.35 15.73C16.53 15.22 16.53 14.78 16.48 14.69C16.42 14.6 16.32 14.56 16.1 14.45Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    }

    case 'Telegram': {
      const bgFill = tone === 'current' ? 'currentColor' : '#0284C7';
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill={bgFill} />
          <path
            d="M17.2 7.4L6.4 11.56C5.66 11.86 5.67 12.27 6.26 12.45L9.03 13.31L15.44 9.27C15.74 9.08 16.02 9.18 15.79 9.39L10.6 14.07L10.41 16.95C10.69 16.95 10.81 16.82 10.97 16.67L12.31 15.37L15.1 17.43C15.61 17.71 15.98 17.57 16.11 16.96L17.93 8.38C18.11 7.64 17.65 7.22 17.2 7.4Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    }

    case 'Google': {
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
          <path
            d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.46Z"
            fill={tone === 'current' ? 'currentColor' : '#4285F4'}
          />
          <path
            d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.92.62-2.1.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.64A10 10 0 0 0 12 22Z"
            fill={tone === 'current' ? 'currentColor' : '#34A853'}
          />
          <path
            d="M6.26 13.73A6 6 0 0 1 5.95 12c0-.6.11-1.18.31-1.73V7.63H2.85a10 10 0 0 0 0 8.74l3.41-2.64Z"
            fill={tone === 'current' ? 'currentColor' : '#FBBC05'}
          />
          <path
            d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 3 14.76 2 12 2a10 10 0 0 0-9.15 5.63l3.41 2.64C7.07 7.85 9.33 6.05 12 6.05Z"
            fill={tone === 'current' ? 'currentColor' : '#EA4335'}
          />
        </svg>
      );
    }
  }
}

export interface SocialChannelItem {
  label: string;
  platform: 'YouTube' | 'Facebook' | 'Instagram' | 'TikTok' | 'LinkedIn';
  url: string;
}

export function SocialChannelLinks({
  channels,
  surface = 'light',
  compact = false,
}: {
  channels: SocialChannelItem[];
  surface?: 'light' | 'dark';
  compact?: boolean;
}) {
  if (channels.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {channels.map((ch) => {
        const isDark = surface === 'dark';
        return (
          <a
            key={ch.platform}
            href={ch.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${ch.label} — abre numa nova janela`}
            title={ch.label}
            className={`group inline-flex items-center gap-2 rounded-lg font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
              compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-xs'
            } ${
              isDark
                ? 'bg-[#123E68]/55 border border-white/15 text-slate-100 hover:bg-[#123E68] hover:border-[#F2B84B]/60 hover:text-white'
                : 'bg-white border border-slate-200 text-[#0B1F3A] hover:border-slate-300 hover:bg-[#F5F8FB] shadow-[0_1px_2px_rgba(11,31,58,0.04)]'
            }`}
          >
            <SocialBrandIcon
              platform={ch.platform}
              tone={isDark ? 'darkSurface' : 'brand'}
              className="w-4 h-4 shrink-0"
            />
            <span>{ch.label}</span>
            <ArrowUpRight
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                isDark ? 'text-slate-400 group-hover:text-[#F2B84B]' : 'text-slate-400 group-hover:text-[#123E68]'
              }`}
              aria-hidden="true"
            />
          </a>
        );
      })}
    </div>
  );
}
