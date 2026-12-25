import { ArrowUpRight, FileText, Image as ImageIcon, MessageSquareQuote, PlayCircle } from 'lucide-react';
import { SkeletonImage } from './Skeleton';
import { SocialBrandIcon } from './SocialBrandIcons';
import { isSafeImageUrl, safeExternalHref } from '../lib/mediaHelpers';
import type { SocialProofItemRecord, SocialProofPlatform, SocialProofType } from '../types/erp';

export const SOCIAL_PROOF_PLATFORMS: SocialProofPlatform[] = [
  'Instagram',
  'Facebook',
  'TikTok',
  'YouTube',
  'LinkedIn',
  'WhatsApp',
  'Google',
];

export const SOCIAL_PROOF_TYPE_LABELS: Record<SocialProofType, string> = {
  post: 'Publicação / Post',
  reel: 'Reel / Vídeo curto',
  review: 'Avaliação / Testemunho',
  before_after: 'Antes & Depois',
};

function ProofTypeIcon({ proofType }: { proofType: SocialProofType }) {
  switch (proofType) {
    case 'reel':
      return <PlayCircle className="w-3.5 h-3.5 shrink-0" />;
    case 'review':
      return <MessageSquareQuote className="w-3.5 h-3.5 shrink-0" />;
    case 'before_after':
      return <ImageIcon className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <FileText className="w-3.5 h-3.5 shrink-0" />;
  }
}

export function SocialProofCard({ item }: { item: SocialProofItemRecord }) {
  const safePostUrl = safeExternalHref(item.postUrl);
  const hasImage = Boolean(item.imageUrl && isSafeImageUrl(item.imageUrl));

  return (
    <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#123E68]/50 transition-colors">
      <div>
        {hasImage && (
          <SkeletonImage
            wrapperClassName="aspect-[4/3] bg-slate-100 border-b border-slate-100"
            src={item.imageUrl!}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}

        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A]">
              <SocialBrandIcon platform={item.platform} className="w-4 h-4 shrink-0" />
              <span>{item.platform}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
              <ProofTypeIcon proofType={item.proofType} />
              <span>{SOCIAL_PROOF_TYPE_LABELS[item.proofType] || 'Publicação'}</span>
            </span>
          </div>

          <h3 className="text-base font-bold text-[#0B1F3A] leading-snug">{item.title}</h3>

          {item.excerpt && (
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {item.excerpt}
            </p>
          )}
        </div>
      </div>

      <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {item.authorLabel ? `${item.authorLabel} · ` : ''}
          <span className="tabular-nums">{item.publishedDate}</span>
        </p>

        {safePostUrl ? (
          <a
            href={safePostUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123E68] hover:text-[#0B1F3A] hover:underline whitespace-nowrap"
          >
            <span>Abrir em {item.platform}</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </a>
        ) : (
          <span className="text-[11px] font-medium text-slate-400">Arquivo das redes</span>
        )}
      </div>
    </article>
  );
}
