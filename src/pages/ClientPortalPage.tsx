import { ExternalLink, MessageCircle } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { useAppContext } from '../context/AppContext';

/**
 * O acompanhamento de pedidos e Ordens de Serviço vive no Portal do Cliente
 * do Ama Tec 365 (fonte oficial dos dados). O site não duplica essa lógica.
 */
const ERP_PORTAL_URL =
  (import.meta.env.VITE_ERP_PORTAL_URL as string | undefined) ||
  'https://sistema-ama-tec.vercel.app/portal-cliente';

export function ClientPortalPage() {
  const { settings } = useAppContext();
  const wa = settings.whatsappNumber.replace(/[^0-9]/g, '');

  return (
    <>
      <SEOHead
        title="Acompanhar Assistência | Ama Tec"
        description="Acompanhe o estado do seu pedido de assistência técnica no Portal do Cliente da Ama Tec."
        path="/portal-cliente"
      />
      <div className="max-w-[720px] mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5 text-center">
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Acompanhar a minha assistência</h1>
          <p className="text-sm text-slate-600">
            O estado do pedido, o orçamento e o histórico da Ordem de Serviço são consultados no
            Portal do Cliente da Ama Tec, com o número do pedido e o código de acesso.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={ERP_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
            >
              Abrir Portal do Cliente <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#0B1F3A]"
            >
              Falar pelo WhatsApp <MessageCircle className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
