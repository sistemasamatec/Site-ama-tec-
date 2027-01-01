import { Link } from 'react-router-dom';
import { ExternalLink, MessageCircle, CalendarCheck } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { useAppContext } from '../context/AppContext';
import { safeExternalHref } from '../lib/mediaHelpers';

const DEFAULT_ERP_PORTAL_URL = 'https://sistema-ama-tec.vercel.app/portal-cliente';

export function ClientPortalPage() {
  const { settings } = useAppContext();
  const portalUrl =
    safeExternalHref((import.meta.env.VITE_ERP_PORTAL_URL || '').trim()) ||
    DEFAULT_ERP_PORTAL_URL;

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

      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href={portalUrl}
            className="group rounded-2xl bg-[#0B1F3A] text-white p-6 flex flex-col gap-3 hover:bg-[#123E68] transition-colors"
          >
            <ExternalLink className="w-6 h-6 text-[#F2B84B]" />
            <h2 className="text-lg font-bold">Entrar no meu portal</h2>
            <p className="text-sm text-slate-300">Acompanhe os seus pedidos no sistema Ama Tec 365.</p>
          </a>
          <Link
            to="/agendamento"
            className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col gap-3 hover:border-[#123E68] transition-colors"
          >
            <CalendarCheck className="w-6 h-6 text-[#123E68]" />
            <h2 className="text-lg font-bold text-[#0B1F3A]">Novo agendamento</h2>
            <p className="text-sm text-slate-600">Peça assistência para um equipamento.</p>
          </Link>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col gap-3 hover:border-[#16A34A] transition-colors"
          >
            <MessageCircle className="w-6 h-6 text-[#16A34A]" />
            <h2 className="text-lg font-bold text-[#0B1F3A]">Apoio por WhatsApp</h2>
            <p className="text-sm text-slate-600">Pergunte pelo estado do seu pedido.</p>
          </a>
        </div>

        <div>
          <h2 className="text-xl font-bold text-[#0B1F3A]">Como acompanhar a sua assistência</h2>
          <ol className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['Faça o pedido', 'Preencha o agendamento com os dados do equipamento e da avaria.'],
              ['Receba o orçamento', 'Apresentamos o orçamento antes de executar o serviço.'],
              ['Acompanhe', 'Consulte o portal ou fale connosco pelo WhatsApp.'],
            ].map(([title, text], i) => (
              <li key={title} className="rounded-xl bg-[#F5F8FB] border border-slate-200 p-5">
                <span className="text-sm font-bold text-[#123E68]">{i + 1}.</span>
                <h3 className="font-semibold text-[#0B1F3A]">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
