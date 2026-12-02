import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, Phone, MessageCircle, ChevronRight } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { findServiceBySlug, SERVICES_CATALOG } from '../data/services';
import { EQUIPMENT_CATALOG } from '../data/catalog';
import { useAppContext } from '../context/AppContext';

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings, trackEvent } = useAppContext();
  const service = findServiceBySlug(slug);

  if (!service) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Serviço não encontrado</h1>
        <p className="text-slate-600 mt-2">Seleccione um dos serviços disponíveis no nosso catálogo.</p>
        <Link
          to="/servicos"
          className="mt-6 inline-block px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
        >
          Ver todos os serviços
        </Link>
      </div>
    );
  }

  const relatedEquipments = EQUIPMENT_CATALOG.filter((eq) =>
    service.relatedEquipmentSlugs.includes(eq.slug)
  );

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Olá Ama Tec, gostaria de obter informações sobre o serviço: ${service.title}.`
  )}`;

  return (
    <>
      <SEOHead
        title={service.seoTitle}
        description={service.seoDescription}
        path={`/servicos/${service.slug}`}
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
            <Link to="/" className="hover:text-white">Início</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/servicos" className="hover:text-white">Serviços</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#F2B84B]">{service.title}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{service.title}</h1>
          <p className="text-slate-200 mt-3 max-w-2xl leading-relaxed">{service.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={`/agendamento?servico=${encodeURIComponent(service.slug)}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e]"
            >
              Agendar este serviço
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', `/servicos/${service.slug}`)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#123E68] text-white text-sm font-semibold hover:bg-[#184c7e]"
            >
              <MessageCircle className="w-4 h-4" />
              Falar com um técnico
            </a>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          {/* 1 & 2. Introdução e Descrição */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Descrição do serviço</h2>
            <p className="text-slate-600 leading-relaxed">{service.description}</p>
          </div>

          {/* 3. Equipamentos abrangidos & 4. Problemas técnicos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Equipamentos abrangidos</h2>
              <ul className="space-y-2 text-sm text-slate-600">
                {service.coveredEquipments.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Problemas técnicos avaliados</h2>
              <ul className="space-y-2 text-sm text-slate-600">
                {service.evaluatedProblems.map((prob) => (
                  <li key={prob} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                    <span>{prob}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5. Processo de atendimento */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Processo de atendimento</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {service.processSteps.map((step, i) => (
                <div key={step} className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200">
                  <p className="text-xs font-mono font-semibold text-[#123E68] tabular-nums">
                    Etapa {String(i + 1).padStart(2, '0')}
                  </p>
                  <p className="text-sm font-medium text-[#0B1F3A] mt-1">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Benefícios */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Benefícios para o cliente</h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {service.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 7. Perguntas frequentes */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Perguntas frequentes</h2>
            <div className="space-y-4">
              {service.faqs.map((faq) => (
                <div key={faq.question} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <h3 className="text-sm font-bold text-[#0B1F3A]">{faq.question}</h3>
                  <p className="text-sm text-slate-600 mt-1">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 10. Links para equipamentos relacionados */}
          {relatedEquipments.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#0B1F3A]">Equipamentos relacionados</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedEquipments.map((eq) => (
                  <Link
                    key={eq.slug}
                    to={`/equipamentos/${eq.slug}`}
                    className="bg-white border border-slate-200 rounded-xl p-4 hover:border-[#123E68] flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs text-slate-500">{eq.categoryLabel}</p>
                      <p className="text-sm font-bold text-[#0B1F3A] mt-0.5">{eq.name}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#123E68]" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 8 & 9. Sidebar Agendamento e Contactos */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-4 sticky top-24">
            <h3 className="text-lg font-bold">Solicitar atendimento</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              O seu pedido entra directamente no ERP Ama Tec para confirmação de data e atribuição de técnico.
            </p>
            <Link
              to={`/agendamento?servico=${encodeURIComponent(service.slug)}`}
              className="block w-full text-center px-4 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e]"
            >
              Agendar avaliação técnica
            </Link>
            <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-slate-300">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#F2B84B]" />
                <span className="tabular-nums">{settings.whatsappNumber}</span>
              </p>
              <p>{settings.email}</p>
            </div>
            <div className="pt-4 border-t border-white/15 space-y-1.5">
              <p className="text-xs font-semibold text-slate-200">Todos os outros serviços</p>
              <div className="flex flex-col gap-1.5">
                {SERVICES_CATALOG.filter((s) => s.slug !== service.slug).map((other) => (
                  <Link
                    key={other.slug}
                    to={`/servicos/${other.slug}`}
                    className="text-xs text-slate-300 hover:text-[#F2B84B] transition-colors"
                  >
                    {other.number}. {other.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
