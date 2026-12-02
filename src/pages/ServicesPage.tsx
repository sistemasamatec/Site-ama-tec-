import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SERVICES_CATALOG } from '../data/services';

export function ServicesPage() {
  return (
    <>
      <SEOHead
        title="Serviços Técnicos — Reparação, Manutenção e Instalação | Ama Tec"
        description="Conheça todos os serviços da Ama Tec em Luanda: reparação de electrodomésticos, manutenção preventiva e correctiva, electrónica, placas e assistência industrial."
        path="/servicos"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">Serviços Ama Tec</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Soluções técnicas para residências, comércio e indústria
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Cada área de serviço possui página própria com equipamentos abrangidos, problemas avaliados, processo de atendimento e agendamento directo no ERP.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SERVICES_CATALOG.map((service) => (
            <Link
              key={service.slug}
              to={`/servicos/${service.slug}`}
              className="group bg-white border border-slate-200 rounded-2xl p-6 hover:border-[#123E68] transition-colors flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-mono font-semibold text-[#123E68] tabular-nums">
                  {service.number}. Serviço Especializado
                </p>
                <h2 className="text-xl font-bold text-[#0B1F3A] mt-2 group-hover:text-[#123E68]">
                  {service.title}
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{service.intro}</p>
                <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
                  Abrange: {service.coveredEquipments.slice(0, 3).join(' · ')}
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between text-xs font-semibold text-[#123E68]">
                <span>Consultar detalhes e agendar</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
