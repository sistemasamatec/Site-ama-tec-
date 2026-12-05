import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MessageCircle, CalendarCheck, ShieldCheck } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { useAppContext } from '../context/AppContext';
import { safeExternalHref } from '../lib/mediaHelpers';

const DEFAULT_ERP_PORTAL_URL = 'https://sistema-ama-tec.vercel.app/portal-cliente';

export function ClientPortalPage() {
  const { settings } = useAppContext();
  const portalUrl =
    safeExternalHref((import.meta.env.VITE_ERP_PORTAL_URL || '').trim()) ||
    DEFAULT_ERP_PORTAL_URL;

  useEffect(() => {
    // Redireciona automaticamente apenas fora de iframes (evita quebrar pré-visualizações incorporadas)
    try {
      if (typeof window !== 'undefined' && window.self === window.top) {
        window.location.replace(portalUrl);
      }
    } catch {
      // Cross-origin iframe guard: mantém cartão com botão explícito
    }
  }, [portalUrl]);

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, gostaria de acompanhar o estado do meu pedido de assistência.'
  )}`;

  return (
    <>
      <SEOHead
        title="Acompanhar Assistência | Ama Tec"
        description="Acompanhe o estado do seu pedido de assistência técnica no Portal do Cliente da Ama Tec."
        path="/portal-cliente"
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Ama Tec 365 · Plataforma Oficial ERP
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Portal do Cliente Ama Tec 365</h1>
          <p className="text-slate-300 mt-2 text-sm max-w-2xl">
            O acompanhamento de pedidos, agendamentos, Ordens de Serviço e orçamentos funciona directamente no portal oficial Ama Tec 365.
          </p>
        </div>
      </section>

      <section className="max-w-[760px] mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 space-y-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-[#F2B84B] flex items-center justify-center mx-auto">
            <ExternalLink className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-[#0B1F3A]">
              Aceder ao Portal do Cliente
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
              Todos os pedidos submetidos no site são encaminhados directamente para o sistema Ama Tec 365. Utilize o botão abaixo para abrir o portal oficial e acompanhar o seu atendimento.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0B1F3A] text-white text-sm font-bold hover:bg-[#123E68] transition-colors"
            >
              <span>Abrir Portal Ama Tec 365</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <Link
              to="/agendamento"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-slate-300 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Novo agendamento</span>
            </Link>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Apoio WhatsApp</span>
            </a>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-center">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>É administrador do site? Entrar na Gestão de Conteúdos</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
