import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Copy, Check, Maximize2, Megaphone, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEFAULT_PROMOTIONS, getPromotionFormatMeta } from '../data/promotions';
import { subscribePublicPromotions } from '../lib/erpService';
import { isSafeImageUrl, safeExternalHref } from '../lib/mediaHelpers';
import { useAppContext } from '../context/AppContext';
import { SocialBrandIcon } from './SocialBrandIcons';
import { SkeletonImage } from './Skeleton';
import type { PromotionItemRecord } from '../types/erp';

export function PromotionsSection() {
  const { settings, isAdmin, trackEvent } = useAppContext();
  const [items, setItems] = useState<PromotionItemRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<PromotionItemRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 1200);
    const unsub = subscribePublicPromotions((remote) => {
      setItems(remote);
      setLoaded(true);
    }, false);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxItem]);

  const activePromotions = items.length > 0 ? items : loaded ? DEFAULT_PROMOTIONS : DEFAULT_PROMOTIONS;
  if (activePromotions.length === 0) return null;

  const whatsappDigits = settings.whatsappNumber.replace(/[^0-9]/g, '');

  const handleCopyCaption = async (promo: PromotionItemRecord) => {
    if (!promo.adCaption) return;
    try {
      await navigator.clipboard.writeText(promo.adCaption);
      setCopiedId(promo.id || promo.title);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <section
      id="promocoes"
      aria-labelledby="promocoes-heading"
      className="bg-white border-y border-slate-200 py-16 scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123E68]">
              <Megaphone className="w-3.5 h-3.5" />
              <span>Promoções & Campanhas</span>
            </p>
            <h2
              id="promocoes-heading"
              className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight"
            >
              Destaques e anúncios em curso
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Consulte as nossas campanhas activas de assistência técnica em Luanda. Não cobramos deslocação e apresentamos orçamento antes da execução.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link
                to="/gestao-amatec?aba=promotions"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] transition-colors whitespace-nowrap"
              >
                Criar anúncio / Gerir
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div
          className={`grid gap-6 ${
            activePromotions.length === 1
              ? 'grid-cols-1 lg:grid-cols-12'
              : activePromotions.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {activePromotions.map((promo) => {
            const meta = getPromotionFormatMeta(promo.format);
            const waText =
              promo.whatsappText?.trim() ||
              `Olá Ama Tec, gostaria de saber mais sobre a campanha: ${promo.title}.`;
            const waHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waText)}`;
            const isInternalCta = !promo.ctaUrl || promo.ctaUrl.startsWith('/');
            const ctaHref = isInternalCta
              ? promo.ctaUrl || '/agendamento'
              : safeExternalHref(promo.ctaUrl) || '/agendamento';
            const promoImg = isSafeImageUrl(promo.imageUrl)
              ? promo.imageUrl
              : '/src/assets/images/hero_amatec_lab_1796190587336.jpg';
            const isSingle = activePromotions.length === 1;
            const isWide = promo.format === '16:9' || promo.format === '16:10';
            const useSplitPoster = promo.format === '16:10' && promo.imageFit !== 'cover';
            const fitClass = promo.imageFit === 'cover' ? 'object-cover' : 'object-contain';

            return (
              <article
                key={promo.id || promo.title}
                className={`bg-[#F5F8FB] border border-slate-200 rounded-2xl overflow-hidden flex flex-col ${
                  isSingle ? 'lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-center' : ''
                }`}
              >
                <div
                  className={`relative bg-[#0B1F3A] overflow-hidden flex flex-col ${
                    isSingle
                      ? isWide
                        ? `lg:col-span-6 w-full`
                        : 'lg:col-span-5 w-full'
                      : 'w-full'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxItem(promo)}
                    aria-label={`Ampliar cartaz: ${promo.title}`}
                    className="group flex flex-col w-full cursor-zoom-in text-left"
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-[#0B1F3A] ${
                        isSingle
                          ? isWide
                            ? `${meta.aspectClass}`
                            : 'aspect-[4/5] max-h-[560px]'
                          : `${meta.aspectClass} max-h-[420px]`
                      }`}
                    >
                      {useSplitPoster ? (
                        <div className="w-full h-full flex bg-[#0B1F3A] relative">
                          {/* Painel editorial Ama Tec (54%) */}
                          <div className="relative z-10 w-[54%] h-full flex flex-col justify-between p-3.5 sm:p-5 md:p-6 bg-[#0B1F3A]">
                            <div className="space-y-1 sm:space-y-1.5">
                              <p className="text-[10px] sm:text-xs font-extrabold tracking-[0.14em] text-[#F2B84B] uppercase">
                                Ama Tec
                              </p>
                              {promo.badge && (
                                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 truncate">
                                  {promo.badge}
                                </p>
                              )}
                            </div>

                            <div className="space-y-1.5 sm:space-y-2.5 my-auto py-1">
                              <h4 className="font-display font-extrabold text-white text-base sm:text-xl md:text-[1.45rem] leading-[1.06] tracking-tight">
                                {promo.title}
                              </h4>
                              <p className="text-[10px] sm:text-xs text-slate-300 leading-snug line-clamp-3">
                                Orçamento antes da execução. Sem taxa de deslocação em Luanda.
                              </p>
                            </div>

                            <div className="pt-2 border-t border-white/15 flex flex-col gap-0.5">
                              <span className="text-[10px] sm:text-xs font-bold text-[#F2B84B] tabular-nums">
                                {settings.whatsappNumber}
                              </span>
                              <span className="text-[9px] sm:text-[10px] text-slate-300 truncate">
                                amatec.ao · Luanda
                              </span>
                            </div>
                          </div>

                          {/* Fotografia real (46% — rácio ~0.736 vs 0.75 da foto 3:4) */}
                          <div className="relative w-[46%] h-full overflow-hidden bg-[#061830]">
                            <SkeletonImage
                              wrapperClassName="w-full h-full bg-[#061830]"
                              src={promoImg}
                              fallbackSrc="/src/assets/images/hero_amatec_lab_1796190587336.jpg"
                              fallbackTitle={promo.title}
                              alt={promo.title}
                              smartFit={false}
                              className="w-full h-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-14 bg-gradient-to-r from-[#0B1F3A] to-transparent"
                            />
                          </div>
                        </div>
                      ) : (
                        <SkeletonImage
                          wrapperClassName="w-full h-full bg-[#0B1F3A]"
                          src={promoImg}
                          fallbackSrc="/src/assets/images/hero_amatec_lab_1796190587336.jpg"
                          fallbackTitle={promo.title}
                          alt={promo.title}
                          smartFit={false}
                          className={`w-full h-full ${fitClass} transition-transform duration-200 group-hover:scale-[1.015]`}
                        />
                      )}
                    </div>
                    <span className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#061830] text-slate-200 text-[11px] font-semibold border-t border-white/10 group-hover:bg-[#0B1F3A] group-hover:text-white transition-colors">
                      <Maximize2 className="w-3.5 h-3.5" />
                      Ampliar cartaz em ecrã inteiro
                    </span>
                  </button>
                </div>

                <div
                  className={`p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                    isSingle ? (isWide ? 'lg:col-span-6' : 'lg:col-span-7') : 'flex-1'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {promo.badge && (
                        <span className="px-2.5 py-1 rounded-md bg-[#F2B84B] text-[#0B1F3A] font-bold">
                          {promo.badge}
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-600 font-medium tabular-nums">
                        Formato {meta.id}
                      </span>
                      {promo.validUntil && (
                        <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                          <Calendar className="w-3.5 h-3.5" />
                          Até {promo.validUntil}
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] leading-snug">
                      {promo.title}
                    </h3>

                    {promo.subtitle && (
                      <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                        {promo.subtitle}
                      </p>
                    )}

                    {promo.adCaption && isSingle && (
                      <div className="mt-2 pt-4 border-t border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#123E68]">
                            Texto pronto para partilhar nas redes sociais
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleCopyCaption(promo)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-[#0B1F3A] hover:border-[#123E68] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {copiedId === (promo.id || promo.title) ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar legenda</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs text-slate-600 whitespace-pre-line bg-white border border-slate-200 rounded-xl p-3.5 leading-relaxed">
                          {promo.adCaption}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('whatsapp_click', '/#promocoes', promo.serviceCategoryId)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
                    >
                      <SocialBrandIcon platform="WhatsApp" tone="current" className="w-4 h-4 shrink-0" />
                      <span>Falar no WhatsApp</span>
                    </a>

                    {isInternalCta ? (
                      <Link
                        to={ctaHref}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68] transition-colors"
                      >
                        <span>{promo.ctaLabel || 'Solicitar orçamento'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : (
                      <a
                        href={ctaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68] transition-colors"
                      >
                        <span>{promo.ctaLabel || 'Saber mais'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Lightbox de visualização em ecrã inteiro */}
      <AnimatePresence>
        {lightboxItem && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxItem(null)}
              className="fixed inset-0 bg-[#0B1F3A]/80 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className={`relative z-10 ${
                lightboxItem.format === '16:10' && lightboxItem.imageFit !== 'cover'
                  ? 'max-w-4xl'
                  : 'max-w-2xl'
              } w-full max-h-[90vh] bg-[#0B1F3A] rounded-2xl overflow-hidden border border-white/15 shadow-2xl flex flex-col`}
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 text-white">
                <p className="text-sm font-semibold truncate">{lightboxItem.title}</p>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Fechar cartaz"
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 overflow-auto flex items-center justify-center bg-[#061830]">
                {lightboxItem.format === '16:10' && lightboxItem.imageFit !== 'cover' ? (
                  <div className="w-full aspect-[16/10] max-h-[76vh] flex bg-[#0B1F3A] rounded-xl overflow-hidden border border-white/10 relative">
                    <div className="relative z-10 w-[54%] h-full flex flex-col justify-between p-5 sm:p-8 md:p-10 bg-[#0B1F3A]">
                      <div className="space-y-1.5">
                        <p className="text-xs sm:text-sm font-extrabold tracking-[0.16em] text-[#F2B84B] uppercase">
                          Ama Tec
                        </p>
                        {lightboxItem.badge && (
                          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                            {lightboxItem.badge}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 sm:space-y-4 my-auto">
                        <h4 className="font-display font-extrabold text-white text-xl sm:text-3xl md:text-4xl leading-[1.04] tracking-tight">
                          {lightboxItem.title}
                        </h4>
                        <p className="text-xs sm:text-sm md:text-base text-slate-300 leading-relaxed max-w-md line-clamp-4">
                          {lightboxItem.subtitle ||
                            'Orçamento apresentado antes da execução. Sem taxa de deslocação em Luanda.'}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs sm:text-base font-bold text-[#F2B84B] tabular-nums">
                          {settings.whatsappNumber}
                        </span>
                        <span className="text-[10px] sm:text-xs text-slate-300">
                          amatec.ao · Luanda · 1200×750
                        </span>
                      </div>
                    </div>

                    <div className="relative w-[46%] h-full overflow-hidden bg-[#061830]">
                      <img
                        src={lightboxItem.imageUrl}
                        alt={lightboxItem.title}
                        className="w-full h-full object-cover object-top"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-20 bg-gradient-to-r from-[#0B1F3A] to-transparent"
                      />
                    </div>
                  </div>
                ) : (
                  <img
                    src={lightboxItem.imageUrl}
                    alt={lightboxItem.title}
                    className="max-h-[78vh] w-auto object-contain rounded-lg"
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
