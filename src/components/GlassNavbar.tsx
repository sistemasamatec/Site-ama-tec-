import { useCallback, useEffect, useRef, useState } from 'react';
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
  UserRound,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { NAV_SERVICE_ITEMS, type NavServiceIcon } from '../data/navServices';
import { useAppContext } from '../context/AppContext';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import { useSafeTriangle } from '../hooks/useSafeTriangle';
import { SmartLink } from './SmartLink';
import { openCommandMenu } from './CommandMenu';

const SERVICE_ICONS: Record<NavServiceIcon, LucideIcon> = {
  Wrench,
  CalendarCheck,
  Settings,
  PackageCheck,
  CircuitBoard,
  Cpu,
  SlidersHorizontal,
  Factory,
  Zap,
  Monitor,
  LayoutGrid,
  ListChecks,
};

/** Anel de foco dourado com folga navy: mantém contraste mínimo de 3:1 sobre vidro claro. */
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B84B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F3A]';

type NavKey = 'inicio' | 'sobre' | 'servicos' | 'portfolio' | 'contactos';

const CENTER_ITEMS: { key: NavKey; label: string; to?: string; icon: LucideIcon }[] = [
  { key: 'inicio', label: 'Início', to: '/', icon: House },
  { key: 'sobre', label: 'Sobre Nós', to: '/sobre-nos', icon: Info },
  { key: 'servicos', label: 'Serviços', icon: Wrench },
  { key: 'portfolio', label: 'Portfólio', to: '/portfolio', icon: Images },
  { key: 'contactos', label: 'Contactos', to: '/contactos', icon: Phone },
];

function activeKeyFor(pathname: string): NavKey | null {
  if (pathname === '/') return 'inicio';
  if (pathname.startsWith('/sobre-nos')) return 'sobre';
  if (pathname.startsWith('/servicos')) return 'servicos';
  if (pathname.startsWith('/portfolio') || pathname.startsWith('/galeria')) return 'portfolio';
  if (pathname.startsWith('/contactos')) return 'contactos';
  return null;
}

/** Estrela de 4 pontas (marca Ama Tec). */
function SparkStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#F2B84B"
        d="M12 1.5c.7 5.9 4.6 9.8 10.5 10.5-5.9.7-9.8 4.6-10.5 10.5-.7-5.9-4.6-9.8-10.5-10.5C7.4 11.3 11.3 7.4 12 1.5Z"
      />
    </svg>
  );
}

const INTRO_KEY = 'amatec_nav_intro';
let introPlayedInMemory = false;

function introAlreadyPlayed(): boolean {
  if (introPlayedInMemory) return true;
  try {
    return window.sessionStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroPlayed() {
  introPlayedInMemory = true;
  try {
    window.sessionStorage.setItem(INTRO_KEY, '1');
  } catch {
    /* sem armazenamento: só não persiste entre recarregamentos */
  }
}

interface GlassNavbarProps {
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export function GlassNavbar({ mobileMenuOpen, onToggleMobileMenu }: GlassNavbarProps) {
  const { settings, isAdmin } = useAppContext();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const isHome = location.pathname === '/';

  const [expanded, setExpanded] = useState(() => (typeof window === 'undefined' ? true : introAlreadyPlayed()));
  const [scrolled, setScrolled] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<NavKey | null>(null);

  const {
    isOpen: megaOpen,
    containerRef: triggerWrapRef,
    submenuRef: panelRef,
    openMenu: openMega,
    closeMenuImmediate: closeMega,
    setIsOpen: setMegaOpen,
    scheduleCloseWithTriangle,
  } = useSafeTriangle(260);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastPointerType = useRef<string>('mouse');
  // Após mudar de rota, o rato continua sobre o painel que está a sair: não deixar o hover reabri-lo.
  const suppressOpenUntil = useRef(0);
  const hoverOpenMega = useCallback(() => {
    if (performance.now() < suppressOpenUntil.current) return;
    openMega();
  }, [openMega]);

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || '');

  // Expansão inicial (uma vez por sessão; não repete a cada mudança de página)
  useEffect(() => {
    if (expanded) {
      markIntroPlayed();
      return;
    }
    const t = window.setTimeout(() => {
      setExpanded(true);
      markIntroPlayed();
    }, reduceMotion ? 0 : 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fecha o mega-menu ao mudar de rota
  useEffect(() => {
    suppressOpenUntil.current = performance.now() + 700;
    closeMega();
    setHoveredKey(null);
  }, [location.pathname, closeMega]);

  // Fecha ao clicar fora e com Escape
  useEffect(() => {
    if (!megaOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerWrapRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      closeMega();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMega();
        triggerBtnRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [megaOpen, closeMega, triggerWrapRef, panelRef]);

  const toggleExpanded = useCallback(() => {
    setExpanded((v) => {
      if (v) closeMega();
      return !v;
    });
  }, [closeMega]);

  const activeKey = activeKeyFor(location.pathname);
  const pillKey = hoveredKey ?? activeKey;

  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34, mass: 0.9 } as const);

  const glassBg = isHome && !scrolled ? 'bg-white/55' : isHome ? 'bg-white/80' : 'bg-white/70';

  const hasLogo = isSafeImageUrl(settings.logoUrl);

  const topOffset = 'max(0.75rem, env(safe-area-inset-top, 0px))';

  return (
    <header
      className="sticky z-40 h-14 pointer-events-none"
      style={{ top: topOffset, marginTop: topOffset }}
    >
      <div className="relative max-w-[1100px] mx-auto px-3 sm:px-4 h-full">
        {/* Cápsula principal */}
        <motion.div
          initial={false}
          animate={{ width: expanded ? '100%' : 56 }}
          transition={spring}
          className={`pointer-events-auto h-14 overflow-hidden rounded-full backdrop-blur-xl border border-white/40 shadow-lg shadow-[#0B1F3A]/10 transition-colors duration-300 ${glassBg}`}
        >
          <nav
            aria-label="Navegação principal"
            className="h-full flex items-center gap-1 pl-2 pr-2 sm:pr-3 whitespace-nowrap"
          >
            <button
              type="button"
              onClick={toggleExpanded}
              aria-label={expanded ? 'Recolher barra de navegação' : 'Expandir barra de navegação'}
              aria-expanded={expanded}
              title={expanded ? 'Recolher barra' : 'Expandir barra'}
              className={`shrink-0 w-10 h-10 rounded-full bg-[#0B1F3A] flex items-center justify-center hover:bg-[#123E68] transition-colors ${FOCUS}`}
            >
              <SparkStar className="w-5 h-5" />
            </button>

            <motion.div
              animate={{ opacity: expanded ? 1 : 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.2, delay: expanded ? 0.12 : 0 }}
              inert={!expanded}
              aria-hidden={!expanded}
              className="flex-1 min-w-0 flex items-center gap-1"
            >
              <SmartLink
                to="/"
                aria-label={`${AMA_TEC_INFO.brandName} — página inicial`}
                className={`ml-1 mr-1 shrink-0 inline-flex items-center rounded-full px-1.5 py-1 text-lg font-bold tracking-tight text-[#0B1F3A] ${FOCUS}`}
              >
                {hasLogo ? (
                  <img
                    src={settings.logoUrl}
                    alt={AMA_TEC_INFO.brandName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-auto max-w-[130px] object-contain"
                  />
                ) : (
                  <span>Ama Tec</span>
                )}
              </SmartLink>

              {/* Centro (desktop) */}
              <ul
                className="hidden lg:flex flex-1 items-center justify-center gap-0.5"
                onMouseLeave={() => setHoveredKey(null)}
              >
                {CENTER_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeKey === item.key;
                  const showPill = pillKey === item.key;
                  const content = (
                    <>
                      {showPill && (
                        <motion.span
                          layoutId="nav-pill"
                          transition={spring}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-white/70 ring-1 ring-[#0B1F3A]/10"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Icon className="hidden xl:block w-4 h-4" aria-hidden="true" />
                        <span>{item.label}</span>
                        {item.key === 'servicos' && (
                          <ChevronDown
                            aria-hidden="true"
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${megaOpen ? 'rotate-180' : ''}`}
                          />
                        )}
                      </span>
                    </>
                  );
                  const base = `relative inline-flex items-center rounded-full px-3 py-2 text-sm font-semibold text-[#0B1F3A] ${FOCUS}`;

                  if (item.key === 'servicos') {
                    return (
                      <li key={item.key}>
                      <div
                        ref={triggerWrapRef}
                        onPointerEnter={(e) => {
                          setHoveredKey(item.key);
                          if (e.pointerType === 'mouse') hoverOpenMega();
                        }}
                        onMouseLeave={(e) => scheduleCloseWithTriangle(e)}
                      >
                        <button
                          ref={triggerBtnRef}
                          type="button"
                          aria-haspopup="true"
                          aria-expanded={megaOpen}
                          aria-controls="mega-servicos"
                          aria-current={isActive ? 'page' : undefined}
                          onPointerDown={(e) => {
                            lastPointerType.current = e.pointerType;
                          }}
                          onFocus={() => setHoveredKey(item.key)}
                          onClick={(e) => {
                            // Rato: o hover já abriu; o clique mantém aberto. Toque/teclado: alterna.
                            if (e.detail > 0 && lastPointerType.current === 'mouse') openMega();
                            else setMegaOpen((v) => !v);
                          }}
                          className={base}
                        >
                          {content}
                        </button>
                      </div>
                      </li>
                    );
                  }

                  return (
                    <li key={item.key}>
                      <SmartLink
                        to={item.to!}
                        aria-current={isActive ? 'page' : undefined}
                        onMouseEnter={() => {
                          setHoveredKey(item.key);
                          closeMega();
                        }}
                        onFocus={() => {
                          setHoveredKey(item.key);
                          closeMega();
                        }}
                        className={base}
                      >
                        {content}
                      </SmartLink>
                    </li>
                  );
                })}
              </ul>

              {/* Direita (desktop) */}
              <div className="hidden lg:flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openCommandMenu(false)}
                  aria-label="Pesquisar no site"
                  title={`Pesquisar (${isMac ? '⌘K' : 'Ctrl+K'})`}
                  className={`w-9 h-9 inline-flex items-center justify-center rounded-full text-[#0B1F3A] hover:bg-white/70 transition-colors ${FOCUS}`}
                >
                  <Search className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
                <SmartLink
                  to="/portal-cliente"
                  aria-label="Portal do Cliente"
                  title="Portal do Cliente"
                  aria-current={location.pathname === '/portal-cliente' ? 'page' : undefined}
                  className={`w-9 h-9 inline-flex items-center justify-center rounded-full text-[#0B1F3A] hover:bg-white/70 transition-colors ${FOCUS}`}
                >
                  <UserRound className="w-[18px] h-[18px]" aria-hidden="true" />
                </SmartLink>
                <SmartLink
                  to="/admin"
                  aria-label={isAdmin ? 'Painel Admin (sessão activa)' : 'Login Admin'}
                  title={isAdmin ? 'Painel Admin (sessão activa)' : 'Login Admin'}
                  className={`w-9 h-9 inline-flex items-center justify-center rounded-full text-[#0B1F3A] transition-colors ${
                    isAdmin ? 'bg-[#F2B84B]/30 ring-1 ring-[#F2B84B] hover:bg-[#F2B84B]/45' : 'hover:bg-white/70'
                  } ${FOCUS}`}
                >
                  <ShieldCheck className="w-[18px] h-[18px]" aria-hidden="true" />
                </SmartLink>
                <SmartLink
                  to="/agendamento"
                  className={`ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#0B1F3A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#123E68] transition-colors ${FOCUS}`}
                >
                  <span className="xl:hidden">Agendar</span>
                  <span className="hidden xl:inline">Agendar Assistência</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </SmartLink>
              </div>

              {/* Direita (telemóvel/tablet) */}
              <div className="flex lg:hidden items-center gap-1 ml-auto shrink-0">
                <button
                  type="button"
                  onClick={() => openCommandMenu(false)}
                  aria-label="Pesquisar no site"
                  title="Pesquisar"
                  className={`w-10 h-10 inline-flex items-center justify-center rounded-full text-[#0B1F3A] hover:bg-white/70 ${FOCUS}`}
                >
                  <Search className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onToggleMobileMenu}
                  aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                  aria-expanded={mobileMenuOpen}
                  title={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                  className={`w-10 h-10 inline-flex items-center justify-center rounded-full text-[#0B1F3A] hover:bg-white/70 ${FOCUS}`}
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
            </motion.div>
          </nav>
        </motion.div>

        {/* Mega-menu: irmão da cápsula (backdrop-blur não funciona dentro de outro backdrop-blur) */}
        <AnimatePresence>
          {megaOpen && expanded && (
            <motion.div
              key="mega-servicos"
              ref={panelRef}
              id="mega-servicos"
              role="region"
              aria-label="Serviços Ama Tec"
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={spring}
              onPointerEnter={hoverOpenMega}
              onMouseLeave={(e) => scheduleCloseWithTriangle(e)}
              className="pointer-events-auto hidden lg:block absolute left-3 right-3 sm:left-4 sm:right-4 top-full mt-2 origin-top rounded-3xl backdrop-blur-xl bg-white/85 border border-white/40 shadow-2xl shadow-[#0B1F3A]/15 max-h-[calc(100dvh-120px)] overflow-y-auto p-5"
            >
              <div className="flex items-center justify-between gap-4 mb-4 px-1">
                <p className="text-xs font-bold tracking-[0.14em] text-[#123E68]">OS NOSSOS SERVIÇOS</p>
                <SmartLink
                  to="/servicos"
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-[#0B1F3A] hover:underline ${FOCUS}`}
                >
                  Ver todos <span aria-hidden="true">→</span>
                </SmartLink>
              </div>

              <ul className="grid grid-cols-2 xl:grid-cols-3 gap-2">
                {NAV_SERVICE_ITEMS.map((item) => {
                  const Icon = SERVICE_ICONS[item.icon];
                  const current = location.pathname === item.to;
                  return (
                    <li key={item.to}>
                      <SmartLink
                        to={item.to}
                        aria-current={current ? 'page' : undefined}
                        className={`group flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-white/90 ${
                          current ? 'bg-white/90 ring-1 ring-[#0B1F3A]/10' : ''
                        } ${FOCUS}`}
                      >
                        <span className="shrink-0 w-11 h-11 rounded-xl bg-[#123E68]/10 border border-[#123E68]/10 text-[#123E68] flex items-center justify-center group-hover:bg-[#123E68] group-hover:text-white transition-colors">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-[#0B1F3A] leading-snug">{item.title}</span>
                          <span className="block text-xs text-slate-600 leading-snug">{item.subtitle}</span>
                        </span>
                      </SmartLink>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 pt-3 border-t border-[#0B1F3A]/10 flex items-center gap-4 px-1 text-xs">
                <SmartLink to="/resultados" className={`rounded-full px-2 py-1 font-medium text-slate-700 hover:text-[#0B1F3A] hover:underline ${FOCUS}`}>
                  Resultados
                </SmartLink>
                <SmartLink to="/blog" className={`rounded-full px-2 py-1 font-medium text-slate-700 hover:text-[#0B1F3A] hover:underline ${FOCUS}`}>
                  Blog Técnico
                </SmartLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
