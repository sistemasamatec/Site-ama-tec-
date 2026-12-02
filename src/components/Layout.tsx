import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Menu,
  X,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  ChevronDown,
  Search,
} from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { SERVICES_CATALOG } from '../data/services';
import { useAppContext } from '../context/AppContext';
import { isSafeImageUrl, safeExternalHref } from '../lib/mediaHelpers';
import { useSafeTriangle } from '../hooks/useSafeTriangle';
import { SmartLink } from './SmartLink';
import { openCommandMenu } from './CommandMenu';
import { AiAssistantWidget } from './AiAssistantWidget';

export function Layout({ children }: { children: React.ReactNode }) {
  const { settings, mapsQuotaExceeded, isAdmin, trackEvent } = useAppContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const {
    isOpen: servicesMenuOpen,
    setIsOpen: setServicesMenuOpen,
    containerRef: servicesContainerRef,
    submenuRef: servicesSubmenuRef,
    openMenu: openServicesMenu,
    closeMenuImmediate: closeServicesMenu,
    scheduleCloseWithTriangle,
  } = useSafeTriangle(260);

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || '');

  useEffect(() => {
    setMobileMenuOpen(false);
    closeServicesMenu();
    const equipMatch = location.pathname.match(/^\/equipamentos\/([a-z0-9-]+)$/);
    trackEvent('pageview', location.pathname, equipMatch?.[1]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, trackEvent, closeServicesMenu]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'Equipamentos', to: '/equipamentos' },
    { label: 'Como Funciona', to: '/como-funciona' },
    { label: 'Portal Cliente', to: '/portal-cliente' },
    { label: 'Contactos', to: '/contactos' },
  ];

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

      {/* Primary Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 pt-safe">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <SmartLink
            to="/"
            className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            {isSafeImageUrl(settings.logoUrl) ? (
              <img
                src={settings.logoUrl}
                alt={AMA_TEC_INFO.brandName}
                referrerPolicy="no-referrer"
                className="h-9 sm:h-10 w-auto max-w-[180px] object-contain"
              />
            ) : (
              <span>Ama Tec</span>
            )}
          </SmartLink>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {/* Services Dropdown with Amazon Safe Triangle hover intent */}
            <div
              ref={servicesContainerRef}
              className="relative"
              onMouseEnter={openServicesMenu}
              onMouseLeave={(e) => scheduleCloseWithTriangle(e)}
            >
              <button
                type="button"
                onClick={() => setServicesMenuOpen((v) => !v)}
                aria-expanded={servicesMenuOpen}
                className={`hit-slop inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  location.pathname.startsWith('/servicos')
                    ? 'text-[#0B1F3A] border-[#F2B84B]'
                    : 'border-transparent hover:text-[#0B1F3A] hover:border-slate-300'
                }`}
              >
                <span>Serviços</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    servicesMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {servicesMenuOpen && (
                  <motion.div
                    ref={servicesSubmenuRef}
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute left-0 top-full pt-2 w-80 z-50 origin-top-left"
                  >
                    <div className="bg-white border border-slate-200 squircle-lg shadow-xl p-2 space-y-0.5">
                      <SmartLink
                        to="/servicos"
                        className="block px-3 py-2 rounded-lg text-xs font-bold text-[#0B1F3A] bg-[#F5F8FB] hover:bg-slate-100"
                      >
                        Ver todos os 10 serviços →
                      </SmartLink>
                      <div className="border-t border-slate-100 my-1" />
                      {SERVICES_CATALOG.map((svc) => (
                        <SmartLink
                          key={svc.slug}
                          to={`/servicos/${svc.slug}`}
                          className={`block px-3 py-1.5 rounded-lg text-xs transition-colors ${
                            location.pathname === `/servicos/${svc.slug}`
                              ? 'bg-[#0B1F3A] text-white font-semibold'
                              : 'text-slate-700 hover:bg-[#F5F8FB] hover:text-[#0B1F3A]'
                          }`}
                        >
                          <span className="tabular-nums">{svc.number}.</span> {svc.title}
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {navLinks.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(item.to));
              return (
                <SmartLink
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#0B1F3A] border-[#F2B84B]'
                      : 'border-transparent hover:text-[#0B1F3A] hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </SmartLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <SmartLink
              to="/admin"
              title="Login Admin & Controlo do Site"
              aria-label="Login Admin"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold squircle-md border transition-colors whitespace-nowrap shrink-0 ${
                isAdmin
                  ? 'border-[#F2B84B] bg-[#0B1F3A]/5 text-[#0B1F3A]'
                  : 'border-slate-200 text-slate-600 hover:text-[#0B1F3A] hover:border-slate-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </SmartLink>
            <SmartLink
              to="/agendamento"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white squircle-md hover:bg-[#123E68] transition-colors whitespace-nowrap shrink-0"
            >
              Agendar Assistência
            </SmartLink>
            <button
              type="button"
              onClick={() => openCommandMenu(false)}
              aria-label="Pesquisar no site"
              className="hit-slop lg:hidden p-2 rounded-lg border border-slate-200 text-[#0B1F3A] hover:bg-slate-100"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
              className="hit-slop lg:hidden p-2 rounded-lg border border-slate-200 text-[#0B1F3A] hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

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

      {/* Direct Full-Site Pages Strip (Desktop/Tablet) with Command Menu trigger & shortcut hint */}
      <nav
        aria-label="Acesso directo a todas as páginas"
        className="hidden md:block bg-white border-b border-slate-200"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {allSitePages.map((page) => {
              const isCurrent =
                page.to === '/'
                  ? location.pathname === '/'
                  : location.pathname === page.to || location.pathname.startsWith(`${page.to}/`);
              return (
                <SmartLink
                  key={page.to}
                  to={page.to}
                  className={`whitespace-nowrap transition-colors ${
                    isCurrent
                      ? 'font-bold text-[#0B1F3A] underline decoration-[#F2B84B] decoration-2 underline-offset-4'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {page.label}
                </SmartLink>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openCommandMenu(false)}
            className="hit-slop inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-slate-200 bg-[#F5F8FB] text-[11px] font-medium text-slate-600 hover:text-[#0B1F3A] hover:border-slate-300 transition-colors shrink-0 whitespace-nowrap"
          >
            <Search className="w-3 h-3 text-[#123E68]" />
            <span>Pesquisa rápida</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px] text-[#0B1F3A]">
              {isMac ? '⌘K' : 'Ctrl+K'}
            </kbd>
          </button>
        </div>
      </nav>

      <main className="flex-1">{children}</main>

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
              NIF: {AMA_TEC_INFO.nif} · Desde {AMA_TEC_INFO.foundedYear}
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
                <span>{settings.address || AMA_TEC_INFO.address}</span>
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
