import { flushSync } from 'react-dom';
import type { NavigateFunction, NavigateOptions, To } from 'react-router-dom';

type RouteLoader = () => Promise<unknown>;

const routeLoaders: Array<{ match: (path: string) => boolean; load: RouteLoader }> = [
  { match: (p) => p === '/', load: () => import('../pages/HomePage') },
  { match: (p) => p === '/sobre-nos', load: () => import('../pages/AboutPage') },
  { match: (p) => p === '/servicos', load: () => import('../pages/ServicesPage') },
  { match: (p) => p.startsWith('/servicos/'), load: () => import('../pages/ServiceDetailPage') },
  { match: (p) => p === '/equipamentos', load: () => import('../pages/EquipmentCatalogPage') },
  { match: (p) => p.startsWith('/equipamentos/'), load: () => import('../pages/EquipmentDetailPage') },
  { match: (p) => p === '/agendamento', load: () => import('../pages/SchedulingPage') },
  { match: (p) => p === '/como-funciona', load: () => import('../pages/HowItWorksPage') },
  { match: (p) => p === '/portfolio' || p === '/galeria', load: () => import('../pages/PortfolioPage') },
  { match: (p) => p === '/resultados', load: () => import('../pages/ResultsPage') },
  { match: (p) => p === '/blog' || p.startsWith('/blog/'), load: () => import('../pages/BlogPage') },
  { match: (p) => p === '/contactos', load: () => import('../pages/ContactPage') },
  { match: (p) => p === '/politica-de-privacidade', load: () => import('../pages/PrivacyPolicyPage') },
  { match: (p) => p === '/cookies', load: () => import('../pages/CookiesPage') },
  { match: (p) => p === '/portal-cliente', load: () => import('../pages/ClientPortalPage') },
  { match: (p) => p === '/carreiras', load: () => import('../pages/careers/CareersHomePage') },
  { match: (p) => p === '/carreiras/quem-somos', load: () => import('../pages/careers/CareersAboutPage') },
  { match: (p) => p === '/carreiras/vagas', load: () => import('../pages/careers/CareersJobsPage') },
  { match: (p) => p.startsWith('/carreiras/vaga/'), load: () => import('../pages/careers/CareersJobDetailPage') },
  { match: (p) => p === '/carreiras/estagios', load: () => import('../pages/careers/CareersInternshipsPage') },
  { match: (p) => p === '/carreiras/candidatura' || p.startsWith('/carreiras/candidatura/'), load: () => import('../pages/careers/CareersApplyPage') },
  { match: (p) => p === '/carreiras/acompanhar', load: () => import('../pages/careers/CareersTrackPage') },
  {
    match: (p) =>
      p.startsWith('/admin') ||
      p.startsWith('/erp-admin') ||
      p === '/login-admin' ||
      p === '/login',
    load: () => import('../pages/ErpAdminPage'),
  },
];

const prefetchedPaths = new Set<string>();

export function prefetchRoute(to: To): void {
  const rawPath = typeof to === 'string' ? to : to.pathname || '/';
  const pathname = rawPath.split('?')[0].split('#')[0] || '/';
  if (prefetchedPaths.has(pathname)) return;
  const entry = routeLoaders.find((r) => r.match(pathname));
  if (!entry) return;
  prefetchedPaths.add(pathname);
  void entry.load().catch(() => {
    prefetchedPaths.delete(pathname);
  });
}

export function prefetchCoreRoutesIdle(): void {
  const corePaths = ['/servicos', '/equipamentos', '/agendamento', '/portal-cliente', '/contactos'];
  const schedule =
    typeof window !== 'undefined' && 'requestIdleCallback' in window
      ? (cb: () => void) =>
          (window as unknown as { requestIdleCallback: (fn: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(cb, { timeout: 2500 })
      : (cb: () => void) => window.setTimeout(cb, 900);

  schedule(() => {
    corePaths.forEach((p) => prefetchRoute(p));
  });
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function navigateWithTransition(
  navigate: NavigateFunction,
  to: To | number,
  options?: NavigateOptions & { direction?: 'forward' | 'back' }
): void {
  const direction = options?.direction || (typeof to === 'number' && to < 0 ? 'back' : 'forward');
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.navDirection = direction;
  }

  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (typeof docWithVT.startViewTransition === 'function' && !prefersReducedMotion()) {
    try {
      const vt = docWithVT.startViewTransition(() => {
        flushSync(() => {
          if (typeof to === 'number') {
            navigate(to);
          } else {
            navigate(to, options);
          }
        });
      });
      void vt.finished.finally(() => {
        if (typeof document !== 'undefined') {
          delete document.documentElement.dataset.navDirection;
        }
      });
      return;
    } catch {
      // Fallback to standard navigation
    }
  }

  if (typeof to === 'number') {
    navigate(to);
  } else {
    navigate(to, options);
  }
}
