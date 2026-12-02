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
  onLoad,
  onError,
  ...rest
}: SkeletonImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const blurStyle = computeBlurHashStyle(String(src || alt || 'amatec'));

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <div className={`relative overflow-hidden ${wrapperClassName}`} style={blurStyle}>
      {!loaded && (
        <div
          aria-hidden="true"
          style={blurStyle}
          className={`absolute inset-0 scale-110 blur-md animate-pulse ${skeletonClassName}`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
        className={`${className} transition-all duration-300 ease-out ${
          loaded ? 'opacity-100 blur-0 scale-100' : 'opacity-0 blur-sm scale-[1.03]'
        }`}
        {...rest}
      />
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
