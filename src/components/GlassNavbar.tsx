import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  House,
  Images,
  Info,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import { SmartLink } from './SmartLink';
import { openCommandMenu } from './CommandMenu';

type CenterNavId = 'home' | 'about' | 'services' | 'portfolio' | 'contact';

// Garante que a expansão inicial da barra só ocorre na primeira visita
let hasPlayedInitialExpand = false;

export interface GlassNavbarProps {
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export function GlassNavbar({ mobileMenuOpen, onToggleMobileMenu }: GlassNavbarProps) {
  const { settings, isAdmin } = useAppContext();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    if (prefersReducedMotion || hasPlayedInitialExpand) return true;
    return false;
  });
  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<CenterNavId | null>(null);
  const [focusedNav, setFocusedNav] = useState<CenterNavId | null>(null);
  const [logoReady, setLogoReady] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLogoReady(false);
    setLogoFailed(false);
  }, [settings.logoUrl]);

  useEffect(() => {
    if (prefersReducedMotion) {
      hasPlayedInitialExpand = true;
      setIsExpanded(true);
      return;
    }
    if (!hasPlayedInitialExpand) {
      hasPlayedInitialExpand = true;
      const timer = window.setTimeout(() => {
        setIsExpanded(true);
      }, 80);
      return () => window.clearTimeout(timer);
    }
  }, [prefersReducedMotion]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setHoveredNav(null);
    setFocusedNav(null);
  }, [location.pathname]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setHoveredNav(null);
        setFocusedNav(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const isHome = location.pathname === '/';

  const activeRouteNav: CenterNavId | null = (() => {
    const p = location.pathname;
    if (p === '/') return 'home';
    if (p === '/sobre-nos') return 'about';
    if (p.startsWith('/servicos') || p.startsWith('/equipamentos') || p === '/como-funciona') {
      return 'services';
    }
    if (p === '/portfolio' || p === '/galeria') return 'portfolio';
    if (p === '/contactos') return 'contact';
    return null;
  })();

  const highlightedNav: CenterNavId | null = hoveredNav ?? focusedNav ?? activeRouteNav;

  const glassSurfaceClass = isHome
    ? scrolled
      ? 'bg-white/80'
      : 'bg-white/55'
    : 'bg-white/70';

  const handleToggleCollapse = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      if (!next) {
        setHoveredNav(null);
        setFocusedNav(null);
      }
      return next;
    });
  };

  const navMotionDuration = prefersReducedMotion ? 0 : 0.45;

  const centerItems: Array<{
    id: CenterNavId;
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { id: 'home', to: '/', label: 'Início', icon: House },
    { id: 'about', to: '/sobre-nos', label: 'Sobre Nós', icon: Info },
    { id: 'services', to: '/servicos', label: 'Serviços', icon: Wrench },
    { id: 'portfolio', to: '/portfolio', label: 'Portfólio', icon: Images },
    { id: 'contact', to: '/contactos', label: 'Contactos', icon: Phone },
  ];

  return (
    <div className="sticky top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-40 mt-3 h-[56px] px-3 sm:px-4 flex items-start justify-center pointer-events-none">
      <div
        ref={rootRef}
        onMouseLeave={() => setHoveredNav(null)}
        className="pointer-events-auto relative w-full max-w-[1100px] flex flex-col items-start"
      >
        {/* Cápsula principal em vidro fosco */}
        <motion.nav
          aria-label="Navegação principal"
          initial={false}
          animate={{
            width: isExpanded ? '100%' : '54px',
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: navMotionDuration, ease: [0.16, 1, 0.3, 1] }
          }
          className={`relative flex items-center h-[54px] p-1.5 rounded-full backdrop-blur-xl border border-white/40 shadow-lg shadow-[#0B1F3A]/10 transition-colors duration-200 overflow-hidden ${glassSurfaceClass}`}
        >
          {/* Botão circular navy esquerdo com estrela de 4 pontas dourada */}
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Recolher barra de navegação' : 'Expandir barra de navegação'}
            title={isExpanded ? 'Recolher barra de navegação' : 'Expandir barra de navegação'}
            className="hit-slop relative z-20 w-10 h-10 rounded-full bg-[#0B1F3A] text-[#F2B84B] flex items-center justify-center shrink-0 hover:bg-[#123E68] transition-colors cursor-pointer"
          >
            <motion.span
              animate={{ rotate: isExpanded ? 0 : -45 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 26 }
              }
              className="flex items-center justify-center"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="w-4 h-4 text-[#F2B84B]"
              >
                <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" />
              </svg>
            </motion.span>
          </button>

          {/* Conteúdo expansível da barra */}
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                key="glass-navbar-content"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 pl-2.5 sm:pl-3 pr-0.5"
              >
                {/* Logótipo */}
                <SmartLink
                  to="/"
                  onFocus={() => setFocusedNav(null)}
                  className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
                >
                  {isSafeImageUrl(settings.logoUrl) && !logoFailed && (
                    <img
                      src={settings.logoUrl}
                      alt={AMA_TEC_INFO.brandName}
                      referrerPolicy="no-referrer"
                      onLoad={(e) => {
                        if (e.currentTarget.naturalWidth > 0) setLogoReady(true);
                      }}
                      onError={() => {
                        setLogoReady(false);
                        setLogoFailed(true);
                      }}
                      className={
                        logoReady
                          ? 'h-7 sm:h-8 w-auto max-w-[115px] sm:max-w-[140px] object-contain'
                          : 'hidden'
                      }
                    />
                  )}
                  {(!isSafeImageUrl(settings.logoUrl) || !logoReady || logoFailed) && (
                    <span>Ama Tec</span>
                  )}
                </SmartLink>

                {/* Links centrais: entrada única para Serviços sem submenu */}
                <div className="hidden lg:flex items-center gap-0.5 shrink-0">
                  {centerItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SmartLink
                        key={item.id}
                        to={item.to}
                        aria-current={activeRouteNav === item.id ? 'page' : undefined}
                        onPointerEnter={() => setHoveredNav(item.id)}
                        onFocus={() => setFocusedNav(item.id)}
                        onBlur={() => setFocusedNav(null)}
                        className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                          highlightedNav === item.id
                            ? 'text-[#0B1F3A] font-semibold'
                            : 'text-[#0B1F3A]/85 hover:text-[#0B1F3A]'
                        }`}
                      >
                        {highlightedNav === item.id && (
                          <motion.span
                            layoutId="nav-pill"
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 420, damping: 32, mass: 0.78 }
                            }
                            className="absolute inset-0 rounded-full bg-white/70 ring-1 ring-[#0B1F3A]/10 -z-10"
                            aria-hidden="true"
                          />
                        )}
                        <Icon className="hidden xl:inline-block w-4 h-4 shrink-0" strokeWidth={1.75} />
                        <span>{item.label}</span>
                      </SmartLink>
                    );
                  })}
                </div>

                {/* Acções direitas (Desktop >= 1024px) */}
                <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCommandMenu(false)}
                    onPointerEnter={() => setHoveredNav(null)}
                    aria-label="Pesquisar no site"
                    title="Pesquisar no site"
                    className="hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center text-[#0B1F3A] hover:bg-white/70 transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4" strokeWidth={1.85} />
                  </button>

                  <SmartLink
                    to="/portal-cliente"
                    onPointerEnter={() => setHoveredNav(null)}
                    aria-label="Portal do Cliente"
                    title="Portal do Cliente"
                    aria-current={location.pathname === '/portal-cliente' ? 'page' : undefined}
                    className="hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center text-[#0B1F3A] hover:bg-white/70 transition-colors"
                  >
                    <User className="w-4 h-4" strokeWidth={1.85} />
                  </SmartLink>

                  {isAdmin && (
                    <SmartLink
                      to="/gestao-amatec"
                      onPointerEnter={() => setHoveredNav(null)}
                      aria-label={isAdmin ? 'Painel Admin (Activo)' : 'Login Administrativo'}
                      title={isAdmin ? 'Painel Admin (Activo)' : 'Login Administrativo'}
                      aria-current={location.pathname === '/gestao-amatec' ? 'page' : undefined}
                      className={`hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors ${
                        isAdmin
                          ? 'bg-[#F2B84B]/30 text-[#0B1F3A] ring-1 ring-[#F2B84B]'
                          : 'text-[#0B1F3A] hover:bg-white/70'
                      }`}
                    >
                      <ShieldCheck
                        className={`w-4 h-4 ${isAdmin ? 'text-[#0B1F3A]' : ''}`}
                        strokeWidth={1.85}
                      />
                    </SmartLink>
                  )}

                  <SmartLink
                    to="/agendamento"
                    onPointerEnter={() => setHoveredNav(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B1F3A] text-white text-xs xl:text-sm font-semibold hover:bg-[#123E68] transition-colors whitespace-nowrap shrink-0 ml-1"
                  >
                    <span className="xl:hidden">Agendar</span>
                    <span className="hidden xl:inline">Agendar Assistência</span>
                    <ArrowRight className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" strokeWidth={2} />
                  </SmartLink>
                </div>

                {/* Cápsula compacta abaixo de 1024px: pesquisa + menu */}
                <div className="flex lg:hidden items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCommandMenu(false)}
                    aria-label="Pesquisar no site"
                    title="Pesquisar no site"
                    className="hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center text-[#0B1F3A] hover:bg-white/60 transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4" strokeWidth={1.9} />
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMobileMenu}
                    aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                    title={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                    aria-expanded={mobileMenuOpen}
                    className="hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center bg-[#0B1F3A] text-white hover:bg-[#123E68] transition-colors cursor-pointer"
                  >
                    {mobileMenuOpen ? (
                      <X className="w-4 h-4" strokeWidth={2} />
                    ) : (
                      <Menu className="w-4 h-4" strokeWidth={2} />
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.nav>
      </div>
    </div>
  );
}
