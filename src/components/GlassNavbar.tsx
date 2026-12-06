import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  CircuitBoard,
  Cpu,
  Factory,
  House,
  Images,
  Info,
  LayoutGrid,
  ListChecks,
  Menu,
  Monitor,
  PackageCheck,
  Phone,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { useSafeTriangle } from '../hooks/useSafeTriangle';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import { SmartLink } from './SmartLink';
import { openCommandMenu } from './CommandMenu';

type CenterNavId = 'home' | 'about' | 'services' | 'portfolio' | 'contact';

interface MegaServiceItem {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  to: string;
}

const MEGA_SERVICES: MegaServiceItem[] = [
  {
    title: 'Reparação de electrodomésticos',
    subtitle: 'Lavar, secar, cozinhar e TV',
    icon: Wrench,
    to: '/servicos/reparacao-electrodomesticos',
  },
  {
    title: 'Manutenção preventiva',
    subtitle: 'Inspecções periódicas',
    icon: CalendarCheck,
    to: '/servicos/manutencao-preventiva',
  },
  {
    title: 'Manutenção correctiva',
    subtitle: 'Avarias e urgências',
    icon: Settings,
    to: '/servicos/manutencao-correctiva',
  },
  {
    title: 'Instalação de equipamentos',
    subtitle: 'Montagem e testes',
    icon: PackageCheck,
    to: '/servicos/instalacao-equipamentos',
  },
  {
    title: 'Assistência electrónica',
    subtitle: 'Diagnóstico de circuitos',
    icon: CircuitBoard,
    to: '/servicos/assistencia-eletronica',
  },
  {
    title: 'Reparação de placas',
    subtitle: 'Recuperação em laboratório',
    icon: Cpu,
    to: '/servicos/reparacao-placas-eletronicas',
  },
  {
    title: 'Sistemas de comando',
    subtitle: 'Accionamentos e sensores',
    icon: SlidersHorizontal,
    to: '/servicos/sistemas-comando',
  },
  {
    title: 'Assistência industrial',
    subtitle: 'Equipamentos trifásicos',
    icon: Factory,
    to: '/servicos/assistencia-industrial',
  },
  {
    title: 'Instalações eléctricas',
    subtitle: 'Quadros e protecções',
    icon: Zap,
    to: '/servicos/instalacoes-eletricas',
  },
  {
    title: 'Informática e comercial',
    subtitle: 'Computadores, POS, balanças',
    icon: Monitor,
    to: '/servicos/informatica-comercial',
  },
  {
    title: 'Equipamentos',
    subtitle: 'Ver o catálogo completo',
    icon: LayoutGrid,
    to: '/equipamentos',
  },
  {
    title: 'Como funciona',
    subtitle: 'Do pedido à entrega',
    icon: ListChecks,
    to: '/como-funciona',
  },
];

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
  const openedByMouseRef = useRef<number>(0);

  useEffect(() => {
    setLogoReady(false);
  }, [settings.logoUrl]);

  const {
    isOpen: servicesMenuOpen,
    setIsOpen: setServicesMenuOpen,
    containerRef: rootRef,
    submenuRef: megaMenuRef,
    openMenu: openServicesMenu,
    closeMenuImmediate: closeServicesMenu,
    scheduleCloseWithTriangle,
  } = useSafeTriangle(260);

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

  // Fecha o mega-menu ao mudar de rota
  useEffect(() => {
    closeServicesMenu();
    setHoveredNav(null);
    setFocusedNav(null);
  }, [location.pathname, closeServicesMenu]);

  // Fecha ao clicar fora ou com Escape
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        closeServicesMenu();
        setHoveredNav(null);
        setFocusedNav(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && servicesMenuOpen) {
        closeServicesMenu();
        setHoveredNav(null);
        setFocusedNav(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [rootRef, servicesMenuOpen, closeServicesMenu]);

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

  const highlightedNav: CenterNavId | null =
    hoveredNav ?? focusedNav ?? (servicesMenuOpen ? 'services' : activeRouteNav);

  const glassSurfaceClass = isHome
    ? scrolled
      ? 'bg-white/80'
      : 'bg-white/55'
    : 'bg-white/70';

  const handleToggleCollapse = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      if (!next) {
        closeServicesMenu();
        setHoveredNav(null);
        setFocusedNav(null);
      }
      return next;
    });
  };

  const handleNavHover = (id: CenterNavId, pointerType?: string) => {
    setHoveredNav(id);
    if (id === 'services') {
      if (pointerType === 'mouse') {
        openedByMouseRef.current = Date.now();
        openServicesMenu();
      }
    } else {
      closeServicesMenu();
    }
  };

  const handleNavFocus = (id: CenterNavId) => {
    setFocusedNav(id);
    if (id !== 'services') {
      closeServicesMenu();
    }
  };

  const navMotionDuration = prefersReducedMotion ? 0 : 0.45;

  return (
    <div className="sticky top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-40 mt-3 h-[56px] px-3 sm:px-4 flex items-start justify-center pointer-events-none">
      <div
        ref={rootRef}
        onMouseLeave={(e) => {
          setHoveredNav(null);
          scheduleCloseWithTriangle(e);
        }}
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
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 pl-2.5 sm:pl-3 pr-0.5"
              >
                {/* Logótipo */}
                <SmartLink
                  to="/"
                  onFocus={() => {
                    setFocusedNav(null);
                    closeServicesMenu();
                  }}
                  className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
                >
                  {isSafeImageUrl(settings.logoUrl) && (
                    <img
                      src={settings.logoUrl}
                      alt={AMA_TEC_INFO.brandName}
                      referrerPolicy="no-referrer"
                      onLoad={(e) => {
                        if (e.currentTarget.naturalWidth > 0) setLogoReady(true);
                      }}
                      onError={() => setLogoReady(false)}
                      className={
                        logoReady
                          ? 'h-7 sm:h-8 w-auto max-w-[115px] sm:max-w-[140px] object-contain'
                          : 'hidden'
                      }
                    />
                  )}
                  {(!isSafeImageUrl(settings.logoUrl) || !logoReady) && (
                    <span>Ama Tec</span>
                  )}
                </SmartLink>

                {/* Links centrais (>= 1024px: texto; >= 1280px: ícone + texto) */}
                <div className="hidden lg:flex items-center gap-0.5 shrink-0">
                  <SmartLink
                    to="/"
                    aria-current={activeRouteNav === 'home' ? 'page' : undefined}
                    onPointerEnter={(e) => handleNavHover('home', e.pointerType)}
                    onFocus={() => handleNavFocus('home')}
                    onBlur={() => setFocusedNav(null)}
                    className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      highlightedNav === 'home'
                        ? 'text-[#0B1F3A] font-semibold'
                        : 'text-[#0B1F3A]/85 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {highlightedNav === 'home' && (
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
                    <House className="hidden xl:inline-block w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Início</span>
                  </SmartLink>

                  <SmartLink
                    to="/sobre-nos"
                    aria-current={activeRouteNav === 'about' ? 'page' : undefined}
                    onPointerEnter={(e) => handleNavHover('about', e.pointerType)}
                    onFocus={() => handleNavFocus('about')}
                    onBlur={() => setFocusedNav(null)}
                    className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      highlightedNav === 'about'
                        ? 'text-[#0B1F3A] font-semibold'
                        : 'text-[#0B1F3A]/85 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {highlightedNav === 'about' && (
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
                    <Info className="hidden xl:inline-block w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Sobre Nós</span>
                  </SmartLink>

                  {/* Botão Serviços que abre o mega-menu */}
                  <button
                    type="button"
                    aria-expanded={servicesMenuOpen}
                    aria-haspopup="menu"
                    aria-current={activeRouteNav === 'services' ? 'page' : undefined}
                    onPointerEnter={(e) => handleNavHover('services', e.pointerType)}
                    onFocus={() => handleNavFocus('services')}
                    onBlur={() => setFocusedNav(null)}
                    onClick={() => {
                      const recentlyOpenedByMouse = Date.now() - openedByMouseRef.current < 260;
                      if (recentlyOpenedByMouse && servicesMenuOpen) return;
                      setServicesMenuOpen((v) => !v);
                    }}
                    className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      highlightedNav === 'services'
                        ? 'text-[#0B1F3A] font-semibold'
                        : 'text-[#0B1F3A]/85 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {highlightedNav === 'services' && (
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
                    <Wrench className="hidden xl:inline-block w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Serviços</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                        servicesMenuOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={2}
                    />
                  </button>

                  <SmartLink
                    to="/portfolio"
                    aria-current={activeRouteNav === 'portfolio' ? 'page' : undefined}
                    onPointerEnter={(e) => handleNavHover('portfolio', e.pointerType)}
                    onFocus={() => handleNavFocus('portfolio')}
                    onBlur={() => setFocusedNav(null)}
                    className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      highlightedNav === 'portfolio'
                        ? 'text-[#0B1F3A] font-semibold'
                        : 'text-[#0B1F3A]/85 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {highlightedNav === 'portfolio' && (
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
                    <Images className="hidden xl:inline-block w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Portfólio</span>
                  </SmartLink>

                  <SmartLink
                    to="/contactos"
                    aria-current={activeRouteNav === 'contact' ? 'page' : undefined}
                    onPointerEnter={(e) => handleNavHover('contact', e.pointerType)}
                    onFocus={() => handleNavFocus('contact')}
                    onBlur={() => setFocusedNav(null)}
                    className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      highlightedNav === 'contact'
                        ? 'text-[#0B1F3A] font-semibold'
                        : 'text-[#0B1F3A]/85 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {highlightedNav === 'contact' && (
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
                    <Phone className="hidden xl:inline-block w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>Contactos</span>
                  </SmartLink>
                </div>

                {/* Ações direitas (Desktop >= 1024px) */}
                <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCommandMenu(false)}
                    onPointerEnter={() => {
                      setHoveredNav(null);
                      closeServicesMenu();
                    }}
                    onFocus={() => closeServicesMenu()}
                    aria-label="Pesquisar no site"
                    title="Pesquisar no site"
                    className="hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center text-[#0B1F3A] hover:bg-white/70 transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4" strokeWidth={1.85} />
                  </button>

                  <SmartLink
                    to="/portal-cliente"
                    onPointerEnter={() => {
                      setHoveredNav(null);
                      closeServicesMenu();
                    }}
                    onFocus={() => closeServicesMenu()}
                    aria-label="Portal do Cliente"
                    title="Portal do Cliente"
                    aria-current={location.pathname === '/portal-cliente' ? 'page' : undefined}
                    className="hit-slop w-9 h-9 rounded-full inline-flex items-center justify-center text-[#0B1F3A] hover:bg-white/70 transition-colors"
                  >
                    <User className="w-4 h-4" strokeWidth={1.85} />
                  </SmartLink>

                  <SmartLink
                    to="/admin"
                    onPointerEnter={() => {
                      setHoveredNav(null);
                      closeServicesMenu();
                    }}
                    onFocus={() => closeServicesMenu()}
                    aria-label={isAdmin ? 'Painel Admin (Activo)' : 'Login Administrativo'}
                    title={isAdmin ? 'Painel Admin (Activo)' : 'Login Administrativo'}
                    aria-current={location.pathname === '/admin' ? 'page' : undefined}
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

                  <SmartLink
                    to="/agendamento"
                    onPointerEnter={() => {
                      setHoveredNav(null);
                      closeServicesMenu();
                    }}
                    onFocus={() => closeServicesMenu()}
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

        {/* Mega-menu "Serviços" — irmão da cápsula (backdrop-blur independente) */}
        <AnimatePresence>
          {isExpanded && servicesMenuOpen && (
            <motion.div
              ref={megaMenuRef}
              key="glass-services-megamenu"
              role="menu"
              aria-label="Os nossos serviços"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.1 }
                  : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
              }
              onMouseEnter={() => {
                setHoveredNav('services');
                openServicesMenu();
              }}
              className="hidden lg:block absolute top-full mt-3 inset-x-0 z-50 rounded-3xl bg-white/85 backdrop-blur-xl border border-white/40 shadow-xl shadow-[#0B1F3A]/15 max-h-[calc(100dvh-120px)] overflow-y-auto p-5 xl:p-6 origin-top"
            >
              {/* Cabeçalho interno */}
              <div className="flex items-center justify-between gap-4 pb-3.5 mb-3.5 border-b border-[#0B1F3A]/10">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#123E68]">
                  OS NOSSOS SERVIÇOS
                </span>
                <SmartLink
                  to="/servicos"
                  onClick={() => closeServicesMenu()}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F3A] hover:text-[#123E68] transition-colors"
                >
                  <span>Ver todos →</span>
                </SmartLink>
              </div>

              {/* Grelha 3x4 (2 colunas em ecrãs médios) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {MEGA_SERVICES.map((item) => {
                  const Icon = item.icon;
                  const isActiveItem = location.pathname === item.to;
                  return (
                    <SmartLink
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      onClick={() => closeServicesMenu()}
                      className={`group flex items-start gap-3 p-2.5 rounded-2xl transition-colors ${
                        isActiveItem
                          ? 'bg-white shadow-sm ring-1 ring-[#0B1F3A]/15'
                          : 'hover:bg-white/80 focus-visible:bg-white/80'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                          isActiveItem
                            ? 'bg-[#0B1F3A] text-[#F2B84B] border-[#0B1F3A]'
                            : 'bg-[#0B1F3A]/8 text-[#0B1F3A] border-[#0B1F3A]/10 group-hover:bg-[#0B1F3A] group-hover:text-[#F2B84B] group-focus-visible:bg-[#0B1F3A] group-focus-visible:text-[#F2B84B]'
                        }`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-bold text-[#0B1F3A] leading-tight">
                          {item.title}
                        </span>
                        <span className="block text-xs text-slate-600 leading-snug mt-0.5">
                          {item.subtitle}
                        </span>
                      </span>
                    </SmartLink>
                  );
                })}
              </div>

              {/* Rodapé discreto do painel */}
              <div className="mt-4 pt-3 border-t border-[#0B1F3A]/10 flex flex-wrap items-center justify-end gap-5 text-xs">
                <SmartLink
                  to="/carreiras"
                  onClick={() => closeServicesMenu()}
                  className="font-semibold text-[#123E68] hover:text-[#0B1F3A] transition-colors"
                >
                  Carreiras — Trabalhe Connosco
                </SmartLink>
                <SmartLink
                  to="/carreiras/estagios"
                  onClick={() => closeServicesMenu()}
                  className="font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors"
                >
                  Estágios
                </SmartLink>
                <SmartLink
                  to="/resultados"
                  onClick={() => closeServicesMenu()}
                  className="font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors"
                >
                  Resultados
                </SmartLink>
                <SmartLink
                  to="/blog"
                  onClick={() => closeServicesMenu()}
                  className="font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors"
                >
                  Blog Técnico
                </SmartLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
