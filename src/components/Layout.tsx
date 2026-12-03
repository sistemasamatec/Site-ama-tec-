import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { SERVICES_CATALOG } from '../data/services';
import { useAppContext } from '../context/AppContext';
import { isSafeImageUrl, safeExternalHref } from '../lib/mediaHelpers';
import { SmartLink } from './SmartLink';
import { openCommandMenu } from './CommandMenu';
import { GlassNavbar } from './GlassNavbar';
import { AiAssistantWidget } from './AiAssistantWidget';

export function Layout({ children }: { children: React.ReactNode }) {
  const { settings, mapsQuotaExceeded, isAdmin, trackEvent } = useAppContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || '');

  useEffect(() => {
    setMobileMenuOpen(false);
    const equipMatch = location.pathname.match(/^\/equipamentos\/([a-z0-9-]+)$/);
    trackEvent('pageview', location.pathname, equipMatch?.[1]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, trackEvent]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const allSitePages = [
    { label: 'Início', to: '/' },
    { label: 'Sobre Nós', to: '/sobre-nos' },
    { label: 'Serviços', to: '/servicos' },
    { label: 'Equipamentos', to: '/equipamentos' },
    { label: 'Agendamento', to: '/agendamento' },
    { label: 'Como Funciona', to: '/como-funciona' },
    { label: 'Portfólio & Vídeos', to: '/portfolio' },
    { label: 'Resultados', to: '/resultados' },
    { label: 'Blog Técnico', to: '/blog' },
    { label: 'Contactos', to: '/contactos' },
    { label: 'Privacidade', to: '/politica-de-privacidade' },
    { label: 'Cookies', to: '/cookies' },
    { label: 'Portal Cliente', to: '/portal-cliente' },
  ];

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, gostaria de solicitar assistência técnica.'
  )}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FB] text-[#0B1F3A]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs md:text-sm text-center sticky top-0 z-50 pt-safe">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {settings.announcementText && (
        <div className="bg-[#0B1F3A] text-[#F2B84B] border-b border-[#123E68] px-4 py-2 text-xs font-medium text-center pt-safe">
          {settings.announcementText}
        </div>
      )}

      {/* Barra flutuante "glass" */}
      <GlassNavbar
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      {/* Swipe-to-dismiss Mobile Menu Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0B1F3A]/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.85 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 420 }}
              dragElastic={{ top: 0.05, bottom: 0.35 }}
              onDragEnd={(_e, info) => {
                if (info.offset.y > 110 || info.velocity.y > 420) {
                  setMobileMenuOpen(false);
                }
              }}
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navegação Ama Tec"
              className="relative z-10 w-full bg-white rounded-t-2xl border-t border-slate-200 shadow-2xl px-4 pt-2 pb-safe max-h-[86vh] overflow-y-auto space-y-4"
            >
              <div className="flex items-center justify-between pt-1 pb-2 border-b border-slate-100">
                <div className="flex-1 flex justify-center pl-8">
                  <div className="w-10 h-1 rounded-full bg-slate-300" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fechar menu móvel"
                  className="hit-slop p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCommandMenu(false);
                }}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 squircle-md bg-[#F5F8FB] border border-slate-200 text-xs font-medium text-slate-600"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#123E68]" />
                  <span>Pesquisar equipamentos, serviços...</span>
                </span>
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px]">
                  {isMac ? '⌘K' : 'Ctrl+K'}
                </kbd>
              </button>

              <div className="space-y-1">
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Páginas do Site
                </p>
                <div className="grid grid-cols-1 gap-0.5">
                  {allSitePages.map((link) => (
                    <SmartLink
                      key={link.to}
                      to={link.to}
                      className={`px-3 py-2.5 rounded-lg text-sm font-medium ${
                        location.pathname === link.to
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-[#0B1F3A] hover:bg-[#F5F8FB]'
                      }`}
                    >
                      {link.label}
                    </SmartLink>
                  ))}
                  <SmartLink
                    to="/admin"
                    className="px-3 py-2.5 rounded-lg text-sm font-semibold text-[#123E68] hover:bg-[#F5F8FB]"
                  >
                    {isAdmin ? 'Painel Admin (Activo)' : 'Login Admin'}
                  </SmartLink>
                </div>
              </div>

              <div className="space-y-1 border-t border-slate-100 pt-3">
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Serviços Especializados (10)
                </p>
                <div className="grid grid-cols-1 gap-0.5">
                  {SERVICES_CATALOG.map((svc) => (
                    <SmartLink
                      key={svc.slug}
                      to={`/servicos/${svc.slug}`}
                      className="px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-[#F5F8FB]"
                    >
                      <span className="tabular-nums">{svc.number}.</span> {svc.title}
                    </SmartLink>
                  ))}
                </div>
              </div>

              <SmartLink
                to="/agendamento"
                className="block w-full text-center px-4 py-3 bg-[#0B1F3A] text-white text-sm font-semibold squircle-md"
              >
                Agendar Assistência
              </SmartLink>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Na página inicial o hero fica por trás da barra flutuante (altura da barra + margem superior) */}
      <main
        className="flex-1"
        style={
          location.pathname === '/'
            ? { marginTop: 'calc(-1 * (max(0.75rem, env(safe-area-inset-top, 0px)) + 3.5rem))' }
            : undefined
        }
      >
        {children}
      </main>

      {/* Institutional Footer */}
      <footer className="bg-[#0B1F3A] text-slate-200 border-t border-[#123E68] mt-16 pb-safe">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            {isSafeImageUrl(settings.logoFooterUrl) ? (
              <img
                src={settings.logoFooterUrl}
                alt={AMA_TEC_INFO.brandName}
                referrerPolicy="no-referrer"
                className="h-10 w-auto max-w-[200px] object-contain mb-2"
              />
            ) : isSafeImageUrl(settings.logoUrl) ? (
              <div className="inline-flex bg-white/95 px-2.5 py-1.5 squircle-md mb-2">
                <img
                  src={settings.logoUrl}
                  alt={AMA_TEC_INFO.brandName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto max-w-[180px] object-contain"
                />
              </div>
            ) : (
              <p className="text-lg font-bold text-white tracking-tight">Ama Tec</p>
            )}
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {AMA_TEC_INFO.legalName}
            </p>
            <p className="text-xs text-slate-400 mt-2 tabular-nums">
              NIF: {AMA_TEC_INFO.nif}
            </p>
            <p className="text-xs text-slate-300 mt-4 leading-relaxed">
              Assistência técnica de equipamento electrónico — reparação, manutenção e instalação para particulares e empresas em Angola.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <SmartLink
                to="/admin"
                className="hit-slop inline-flex items-center gap-1.5 text-xs text-[#F2B84B] hover:text-white font-semibold transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {isAdmin ? 'Painel Admin ERP (Activo)' : 'Login Admin / Controlo do Site'}
              </SmartLink>
              <button
                type="button"
                onClick={() => openCommandMenu(true)}
                className="hit-slop text-xs text-slate-400 hover:text-white transition-colors"
              >
                Atalhos (?)
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Páginas do Site</h3>
            <ul className="grid grid-cols-1 gap-2 text-xs text-slate-300">
              {allSitePages.map((p) => (
                <li key={p.to}>
                  <SmartLink to={p.to} className="hit-slop hover:text-[#F2B84B] transition-colors">
                    {p.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Todos os Serviços</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              {SERVICES_CATALOG.map((svc) => (
                <li key={svc.slug}>
                  <SmartLink
                    to={`/servicos/${svc.slug}`}
                    className="hit-slop hover:text-[#F2B84B] transition-colors"
                  >
                    <span className="tabular-nums">{svc.number}.</span> {svc.title}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Atendimento & Morada</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F2B84B] shrink-0 mt-0.5" />
                <span>
                  {settings.address || AMA_TEC_INFO.address}
                  <br />
                  {AMA_TEC_INFO.secondaryAddress}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F2B84B] shrink-0" />
                <a
                  href={`tel:${settings.whatsappNumber.replace(/\s+/g, '')}`}
                  className="hit-slop hover:text-white tabular-nums"
                >
                  {settings.whatsappNumber}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <a
                  href={`tel:${settings.phoneSecondary.replace(/\s+/g, '')}`}
                  className="hit-slop hover:text-white tabular-nums"
                >
                  {settings.phoneSecondary}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#F2B84B] shrink-0" />
                <a href={`mailto:${settings.email}`} className="hit-slop hover:text-white">
                  {settings.email}
                </a>
              </li>
            </ul>
            <div className="mt-4 pt-4 border-t border-[#123E68] text-xs text-slate-300 space-y-1">
              <p>{settings.businessHoursWeekdays}</p>
              <p>{settings.businessHoursSaturday}</p>
            </div>
            {(safeExternalHref(settings.youtubeUrl) ||
              safeExternalHref(settings.facebookUrl) ||
              safeExternalHref(settings.instagramUrl) ||
              safeExternalHref(settings.tiktokUrl) ||
              safeExternalHref(settings.linkedinUrl)) && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-300">
                {safeExternalHref(settings.youtubeUrl) && (
                  <a href={safeExternalHref(settings.youtubeUrl)!} target="_blank" rel="noopener noreferrer" className="hit-slop hover:text-[#F2B84B]">YouTube</a>
                )}
                {safeExternalHref(settings.facebookUrl) && (
                  <a href={safeExternalHref(settings.facebookUrl)!} target="_blank" rel="noopener noreferrer" className="hit-slop hover:text-[#F2B84B]">Facebook</a>
                )}
                {safeExternalHref(settings.instagramUrl) && (
                  <a href={safeExternalHref(settings.instagramUrl)!} target="_blank" rel="noopener noreferrer" className="hit-slop hover:text-[#F2B84B]">Instagram</a>
                )}
                {safeExternalHref(settings.tiktokUrl) && (
                  <a href={safeExternalHref(settings.tiktokUrl)!} target="_blank" rel="noopener noreferrer" className="hit-slop hover:text-[#F2B84B]">TikTok</a>
                )}
                {safeExternalHref(settings.linkedinUrl) && (
                  <a href={safeExternalHref(settings.linkedinUrl)!} target="_blank" rel="noopener noreferrer" className="hit-slop hover:text-[#F2B84B]">LinkedIn</a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#123E68]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 tabular-nums">
            <p>© {new Date().getFullYear()} {AMA_TEC_INFO.legalName}. Todos os direitos reservados.</p>
            <p>https://amatec.ao · Luanda, Angola</p>
          </div>
        </div>
      </footer>

      {/* Compact Floating Action Pair: WhatsApp + AI Assistant with safe-area insets */}
      <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] right-[calc(1rem+env(safe-area-inset-right,0px))] z-40 flex items-center gap-2.5">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('whatsapp_click', location.pathname)}
          aria-label="Falar por WhatsApp com a Ama Tec"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-full bg-[#16A34A] text-white text-xs font-semibold shadow-lg hover:bg-[#15803D] transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
        <AiAssistantWidget />
      </div>
    </div>
  );
}
