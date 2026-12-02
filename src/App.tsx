import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { EquipmentCatalogPage } from './pages/EquipmentCatalogPage';
import { EquipmentDetailPage } from './pages/EquipmentDetailPage';
import { SchedulingPage } from './pages/SchedulingPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ResultsPage } from './pages/ResultsPage';
import { BlogPage } from './pages/BlogPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ClientPortalPage } from './pages/ClientPortalPage';
import { ErpAdminPage } from './pages/ErpAdminPage';

function NotFoundPage() {
  return (
    <div className="max-w-[700px] mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="text-3xl font-bold text-[#0B1F3A]">Página não encontrada</h1>
      <p className="text-sm text-slate-600">
        O endereço solicitado não existe ou foi actualizado.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
      >
        Voltar à página inicial
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/sobre-nos" element={<AboutPage />} />
              <Route path="/servicos" element={<ServicesPage />} />
              <Route path="/servicos/:slug" element={<ServiceDetailPage />} />
              <Route path="/equipamentos" element={<EquipmentCatalogPage />} />
              <Route path="/equipamentos/:slug" element={<EquipmentDetailPage />} />
              <Route path="/agendamento" element={<SchedulingPage />} />
              <Route path="/como-funciona" element={<HowItWorksPage />} />
              <Route path="/portfolio" element={<PortfolioPage />} />
              <Route path="/resultados" element={<ResultsPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogPage />} />
              <Route path="/contactos" element={<ContactPage />} />
              <Route path="/politica-de-privacidade" element={<PrivacyPolicyPage />} />
              <Route path="/portal-cliente" element={<ClientPortalPage />} />
              <Route path="/erp-admin" element={<ErpAdminPage />} />
              <Route path="/admin" element={<ErpAdminPage />} />
              <Route path="/admin/login" element={<ErpAdminPage />} />
              <Route path="/login-admin" element={<ErpAdminPage />} />
              <Route path="/login" element={<ErpAdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
