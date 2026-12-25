import React, { useEffect, useRef, useState } from 'react';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`}
    />
  );
}

interface SkeletonImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  skeletonClassName?: string;
  fallbackSrc?: string;
  fallbackTitle?: string;
  smartFit?: boolean;
}

const BLURHASH_PALETTES = [
  ['#0B1F3A', '#123E68', '#334155', '#F2B84B'],
  ['#1E293B', '#0F172A', '#123E68', '#94A3B8'],
  ['#0B1F3A', '#1E3A5F', '#475569', '#E2E8F0'],
  ['#172554', '#1E40AF', '#0B1F3A', '#F2B84B'],
];

function computeBlurHashStyle(seedStr: string): React.CSSProperties {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const palette = BLURHASH_PALETTES[hash % BLURHASH_PALETTES.length];
  const x1 = 18 + (hash % 35);
  const y1 = 20 + ((hash >> 3) % 40);
  const x2 = 55 + ((hash >> 5) % 35);
  const y2 = 45 + ((hash >> 7) % 40);
  return {
    backgroundColor: palette[0],
    backgroundImage: [
      `radial-gradient(circle at ${x1}% ${y1}%, ${palette[1]}cc 0%, transparent 62%)`,
      `radial-gradient(circle at ${x2}% ${y2}%, ${palette[3]}55 0%, transparent 58%)`,
      `linear-gradient(135deg, ${palette[0]} 0%, ${palette[2]} 100%)`,
    ].join(', '),
  };
}

export function SkeletonImage({
  wrapperClassName = '',
  skeletonClassName = '',
  className = '',
  src,
  alt,
  fallbackSrc,
  fallbackTitle,
  smartFit = false,
  onLoad,
  onError,
  ...rest
}: SkeletonImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [activeSrc, setActiveSrc] = useState<string | undefined>(src);
  const [triedFallback, setTriedFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [useContain, setUseContain] = useState(false);
  const blurStyle = computeBlurHashStyle(String(activeSrc || alt || 'amatec'));

  useEffect(() => {
    setActiveSrc(src);
    setTriedFallback(false);
    setFailed(false);
    setUseContain(false);
  }, [src]);

  useEffect(() => {
    const el = imgRef.current;
    if (!activeSrc) {
      setFailed(true);
      setLoaded(true);
      return;
    }
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        if (smartFit && el.naturalHeight > 0) {
          setUseContain(el.naturalWidth / el.naturalHeight < 1.25);
        }
        setLoaded(true);
        setFailed(false);
      } else {
        setLoaded(false);
      }
    } else {
      setLoaded(false);
    }
  }, [activeSrc, smartFit]);

  const effectiveClassName = smartFit
    ? useContain
      ? className.replace(/\bobject-cover\b/g, 'object-contain')
      : className
    : className;

  return (
    <div
      className={`relative overflow-hidden ${wrapperClassName}`}
      style={useContain || failed ? { backgroundColor: '#0B1F3A', ...blurStyle } : blurStyle}
    >
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          style={blurStyle}
          className={`absolute inset-0 scale-110 blur-md animate-pulse ${skeletonClassName}`}
        />
      )}
      {failed ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white/90">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-7 h-7 text-[#F2B84B] mb-2 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="m21 15-5-5L5 20" />
          </svg>
          <p className="text-xs font-semibold line-clamp-2 max-w-[90%]">
            {fallbackTitle || alt || 'Ama Tec'}
          </p>
        </div>
      ) : (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (smartFit && el.naturalHeight > 0) {
              setUseContain(el.naturalWidth / el.naturalHeight < 1.25);
            }
            setLoaded(true);
            setFailed(false);
            onLoad?.(e);
          }}
          onError={(e) => {
            if (fallbackSrc && !triedFallback && activeSrc !== fallbackSrc) {
              setTriedFallback(true);
              setUseContain(false);
              setActiveSrc(fallbackSrc);
              return;
            }
            setFailed(true);
            setLoaded(true);
            onError?.(e);
          }}
          className={`${effectiveClassName} transition-opacity duration-200 ease-out ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...rest}
        />
      )}
    </div>
  );
}

export function RequestCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="A carregar pedidos">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <Skeleton className="h-3.5 w-64 max-w-full" />
              <Skeleton className="h-5 w-72 max-w-full" />
              <Skeleton className="h-4 w-full max-w-xl" />
            </div>
            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-7 w-28" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WorkOrderCardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="A carregar ordens de serviço">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-5 w-56" />
            </div>
            <Skeleton className="h-7 w-32" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileFormSkeleton() {
  return (
    <div
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 max-w-2xl space-y-5"
      aria-busy="true"
      aria-label="A carregar perfil"
    >
      <Skeleton className="h-6 w-60" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-10 w-full" />
      </div>
      <Skeleton className="h-10 w-40" />
    </div>
  );
}

export function GuestTrackResultSkeleton() {
  return (
    <div
      className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-2.5"
      aria-busy="true"
      aria-label="A consultar pedido"
    >
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-32" />
      </div>
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-36" />
    </div>
  );
}

export function PortalDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="A carregar Portal do Cliente">
      <section className="bg-[#0B1F3A] text-white py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="h-3.5 w-44 rounded bg-white/15 animate-pulse" />
            <div className="h-8 w-64 rounded-lg bg-white/20 animate-pulse" />
            <div className="h-3.5 w-48 rounded bg-white/15 animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-36 rounded-lg bg-[#F2B84B]/40 animate-pulse" />
            <div className="h-9 w-20 rounded-lg bg-white/15 animate-pulse" />
          </div>
        </div>
      </section>
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap gap-2 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-36" />
        </div>
        <RequestCardsSkeleton count={3} />
      </section>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="A carregar Painel Administrativo">
      <section className="bg-[#0B1F3A] text-white py-8">
        <div className="max-w-[1300px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3.5 w-52 rounded bg-white/15 animate-pulse" />
            <div className="h-7 w-80 max-w-full rounded-lg bg-white/20 animate-pulse" />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <div className="h-9 w-32 rounded-lg bg-white/15 animate-pulse" />
            <div className="h-9 w-24 rounded-lg bg-white/15 animate-pulse" />
            <div className="h-9 w-20 rounded-lg bg-white/15 animate-pulse" />
          </div>
        </div>
      </section>
      <section className="max-w-[1300px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap gap-2 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-44" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
          <Skeleton className="h-9 w-full max-w-md" />
          <Skeleton className="h-9 w-40" />
        </div>
        <RequestCardsSkeleton count={3} />
      </section>
    </div>
  );
}

export function ClientRowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="divide-y divide-slate-100" aria-busy="true" aria-label="A carregar registos">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="py-3 space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
          <Skeleton className="h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function PortfolioCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-busy="true"
      aria-label="A carregar portfólio"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
        >
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="p-6 space-y-3 flex-1">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-5 w-48" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-5/6" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlogPostsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 gap-6"
      aria-busy="true"
      aria-label="A carregar artigos"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
        >
          <Skeleton className="aspect-[16/9] w-full rounded-none" />
          <div className="p-6 space-y-3">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlogArticleSkeleton() {
  return (
    <div
      className="max-w-[880px] mx-auto px-4 sm:px-6 py-12 space-y-8"
      aria-busy="true"
      aria-label="A carregar artigo"
    >
      <Skeleton className="h-4 w-36" />
      <div className="space-y-3">
        <Skeleton className="h-3.5 w-48" />
        <Skeleton className="h-9 w-5/6" />
        <Skeleton className="h-5 w-full" />
      </div>
      <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}

export function ResultsCasesSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-slate-200" aria-busy="true" aria-label="A carregar casos técnicos">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-4 w-full max-w-lg" />
          </div>
          <Skeleton className="h-4 w-48" />
        </div>
      ))}
    </div>
  );
}
