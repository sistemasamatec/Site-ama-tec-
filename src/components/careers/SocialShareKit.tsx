import { useMemo, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { SocialBrandIcon } from '../SocialBrandIcons';
import { OPPORTUNITY_TYPE_LABELS } from '../../data/careers';
import type { JobPostingRecord } from '../../types/erp';

function buildShareText(job: JobPostingRecord, url: string): string {
  const oppLabel = OPPORTUNITY_TYPE_LABELS[job.opportunityType] || 'Oportunidade';
  const tags =
    (job.shareHashtags || '').trim() ||
    '#AmaTec #AmaTecCarreiras #EmpregoAngola #Luanda #RecrutamentoAngola';
  return [
    `Oportunidade na Ama Tec (${oppLabel}): ${job.title}`,
    `Área: ${job.department} · Local: ${job.location}`,
    job.closingDate ? `Candidaturas até: ${job.closingDate}` : '',
    `Candidate-se no portal oficial Ama Tec Carreiras: ${url}`,
    '',
    tags,
  ]
    .filter(Boolean)
    .join('\n');
}

export function SocialShareKit({ job }: { job: JobPostingRecord }) {
  const [copiedMode, setCopiedMode] = useState<'url' | 'post' | 'ig' | 'tiktok' | null>(null);

  const canonicalUrl = `https://amatec.ao/carreiras/vaga/${job.slug}`;
  const shareText = useMemo(() => buildShareText(job, canonicalUrl), [job, canonicalUrl]);

  const copyText = async (text: string, mode: 'url' | 'post' | 'ig' | 'tiktok') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode((prev) => (prev === mode ? null : prev)), 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const trackedUrl = (source: string) =>
    `${canonicalUrl}?utm_source=${encodeURIComponent(source)}&utm_medium=social&utm_campaign=${encodeURIComponent(job.code || job.slug)}`;

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(trackedUrl('facebook'))}&quote=${encodeURIComponent(shareText)}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(buildShareText(job, trackedUrl('whatsapp')))}`;
  const linkedinHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(trackedUrl('linkedin'))}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(trackedUrl('telegram'))}&text=${encodeURIComponent(`Vaga na Ama Tec: ${job.title} — ${job.location}`)}`;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-[#123E68]" />
          <h2 className="text-base font-bold text-[#0B1F3A]">
            Partilhar oportunidade nas redes sociais
          </h2>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums">{job.code}</span>
      </div>

      <p className="text-xs text-slate-600 leading-relaxed">
        Partilhe esta oportunidade oficial ou copie a legenda pronta com hashtags para divulgação em canais da Ama Tec.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] hover:border-slate-300 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap"
        >
          <SocialBrandIcon platform="WhatsApp" className="w-4 h-4 shrink-0" />
          <span>WhatsApp Business</span>
        </a>
        <a
          href={facebookHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] hover:border-slate-300 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap"
        >
          <SocialBrandIcon platform="Facebook" className="w-4 h-4 shrink-0" />
          <span>Facebook</span>
        </a>
        <a
          href={linkedinHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] hover:border-slate-300 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap"
        >
          <SocialBrandIcon platform="LinkedIn" className="w-4 h-4 shrink-0" />
          <span>LinkedIn</span>
        </a>
        <a
          href={telegramHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] hover:border-slate-300 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap"
        >
          <SocialBrandIcon platform="Telegram" className="w-4 h-4 shrink-0" />
          <span>Telegram</span>
        </a>
        <button
          type="button"
          onClick={() => void copyText(buildShareText(job, trackedUrl('instagram')), 'ig')}
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] hover:border-slate-300 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap cursor-pointer"
        >
          <SocialBrandIcon platform="Instagram" className="w-4 h-4 shrink-0" />
          <span>{copiedMode === 'ig' ? 'Copiado p/ Instagram' : 'Instagram'}</span>
        </button>
        <button
          type="button"
          onClick={() => void copyText(buildShareText(job, trackedUrl('tiktok')), 'tiktok')}
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F8FB] hover:border-slate-300 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap cursor-pointer"
        >
          <SocialBrandIcon platform="TikTok" className="w-4 h-4 shrink-0" />
          <span>{copiedMode === 'tiktok' ? 'Copiado p/ TikTok' : 'TikTok'}</span>
        </button>
      </div>

      <div className="pt-3 border-t border-slate-100 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copyText(canonicalUrl, 'url')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
          >
            {copiedMode === 'url' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#123E68]" />
            )}
            <span>{copiedMode === 'url' ? 'Link copiado' : 'Copiar link da vaga'}</span>
          </button>

          <button
            type="button"
            onClick={() => void copyText(shareText, 'post')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
          >
            {copiedMode === 'post' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#123E68]" />
            )}
            <span>{copiedMode === 'post' ? 'Texto e hashtags copiados' : 'Copiar texto pronto + hashtags'}</span>
          </button>
        </div>

        <pre className="p-3 rounded-lg bg-[#F5F8FB] border border-slate-200 text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
          {shareText}
        </pre>
      </div>
    </section>
  );
}
