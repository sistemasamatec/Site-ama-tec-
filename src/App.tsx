import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Routes, Route, useLocation, useParams } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { CommandMenu } from './components/CommandMenu';
import { PredictiveBackHandler } from './components/PredictiveBackHandler';
import { SmartLink } from './components/SmartLink';
import { Skeleton } from './components/Skeleton';
import { prefetchCoreRoutesIdle } from './lib/routePrefetch';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage })));
const UnifiedServiceDetailPage = lazy(() => import('./pages/UnifiedServiceDetailPage').then((m) => ({ default: m.UnifiedServiceDetailPage })));
const SchedulingPage = lazy(() => import('./pages/SchedulingPage').then((m) => ({ default: m.SchedulingPage })));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage })));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const BlogPage = lazy(() => import('./pages/BlogPage').then((m) => ({ default: m.BlogPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const CookiesPage = lazy(() => import('./pages/CookiesPage').then((m) => ({ default: m.CookiesPage })));
const ClientPortalPage = lazy(() => import('./pages/ClientPortalPage').then((m) => ({ default: m.ClientPortalPage })));
const ErpAdminPage = lazy(() => import('./pages/ErpAdminPage').then((m) => ({ default: m.ErpAdminPage })));
const CareersHomePage = lazy(() => import('./pages/careers/CareersHomePage').then((m) => ({ default: m.CareersHomePage })));
const CareersAboutPage = lazy(() => import('./pages/careers/CareersAboutPage').then((m) => ({ default: m.CareersAboutPage })));
const CareersJobsPage = lazy(() => import('./pages/careers/CareersJobsPage').then((m) => ({ default: m.CareersJobsPage })));
const CareersJobDetailPage = lazy(() => import('./pages/careers/CareersJobDetailPage').then((m) => ({ default: m.CareersJobDetailPage })));
const CareersInternshipsPage = lazy(() => import('./pages/careers/CareersInternshipsPage').then((m) => ({ default: m.CareersInternshipsPage })));
const CareersApplyPage = lazy(() => import('./pages/careers/CareersApplyPage').then((m) => ({ default: m.CareersApplyPage })));
const CareersTrackPage = lazy(() => import('./pages/careers/CareersTrackPage').then((m) => ({ default: m.CareersTrackPage })));

function RouteLoadingFallback() {
  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-6" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-96 max-w-full" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="h-56 w-full squircle-lg" />
        <Skeleton className="h-56 w-full squircle-lg" />
        <Skeleton className="h-56 w-full squircle-lg" />
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="max-w-[700px] mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="text-3xl font-bold text-[#0B1F3A]">Página não encontrada</h1>
      <p className="text-sm text-slate-600">
        O endereço solicitado não existe ou foi actualizado.
      </p>
      <SmartLink
        to="/"
        className="inline-block px-5 py-2.5 squircle-md bg-[#0B1F3A] text-white text-sm font-semibold"
      >
        Voltar à página inicial
      </SmartLink>
    </div>
  );
}

function EquipmentLegacyRedirect() {
  const { slug } = useParams();
  const location = useLocation();
  const target = slug ? `/servicos/${slug}${location.search}` : `/servicos${location.search}`;
  return <Navigate to={target} replace />;
}

function EquipmentsIndexRedirect() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const cat = params.get('categoria');
  if (cat) {
    params.delete('categoria');
    params.set('area', cat);
  }
  const qs = params.toString();
  return <Navigate to={qs ? `/servicos?${qs}` : '/servicos'} replace />;
}

export default function App() {
  useEffect(() => {
    prefetchCoreRoutesIdle();
  }, []);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AppProvider>
            <BrowserRouter>
              <PredictiveBackHandler />
              <CommandMenu />
              <Layout>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/sobre-nos" element={<AboutPage />} />
                    <Route path="/servicos" element={<ServicesPage />} />
                    <Route path="/servicos/:slug" element={<UnifiedServiceDetailPage />} />
                    <Route path="/equipamentos" element={<EquipmentsIndexRedirect />} />
                    <Route path="/equipamentos/:slug" element={<EquipmentLegacyRedirect />} />
                    <Route path="/agendamento" element={<SchedulingPage />} />
                    <Route path="/como-funciona" element={<HowItWorksPage />} />
                    <Route path="/portfolio" element={<PortfolioPage />} />
                    <Route path="/galeria" element={<Navigate to="/portfolio" replace />} />
                    <Route path="/resultados" element={<ResultsPage />} />
                    <Route path="/blog" element={<BlogPage />} />
                    <Route path="/blog/:slug" element={<BlogPage />} />
                    <Route path="/contactos" element={<ContactPage />} />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/politica-de-privacidade" element={<PrivacyPolicyPage />} />
                    <Route path="/cookies" element={<CookiesPage />} />
                    <Route path="/portal-cliente" element={<ClientPortalPage />} />
                    <Route path="/carreiras" element={<CareersHomePage />} />
                    <Route path="/carreiras/quem-somos" element={<CareersAboutPage />} />
                    <Route path="/carreiras/vagas" element={<CareersJobsPage />} />
                    <Route path="/carreiras/vaga/:slug" element={<CareersJobDetailPage />} />
                    <Route path="/carreiras/estagios" element={<CareersInternshipsPage />} />
                    <Route path="/carreiras/candidatura" element={<CareersApplyPage />} />
                    <Route path="/carreiras/candidatura/:slug" element={<CareersApplyPage />} />
                    <Route path="/carreiras/acompanhar" element={<CareersTrackPage />} />
                    <Route path="/erp-admin" element={<Navigate to="/admin" replace />} />
                    <Route path="/admin" element={<ErpAdminPage />} />
                    <Route path="/admin/login" element={<ErpAdminPage />} />
                    <Route path="/login-admin" element={<Navigate to="/admin" replace />} />
                    <Route path="/login" element={<Navigate to="/admin" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </Layout>
            </BrowserRouter>
          </AppProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
