import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight, Info, MessageSquare, Wrench } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { EQUIPMENT_CATALOG, findEquipmentBySlug } from '../data/catalog';
import { SERVICES_CATALOG } from '../data/services';
import { resolveEquipmentImage } from '../lib/mediaHelpers';

export function EquipmentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings, trackEvent } = useAppContext();
  const equipment = findEquipmentBySlug(slug);

  if (!equipment) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Equipamento não encontrado</h1>
        <p className="text-slate-600 mt-2">
          Consulte o catálogo completo de equipamentos assistidos pela Ama Tec.
        </p>
        <Link
          to="/equipamentos"
          className="mt-6 inline-block px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
        >
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const siblings = EQUIPMENT_CATALOG.filter(
    (e) => e.categoryId === equipment.categoryId && e.slug !== equipment.slug
  ).slice(0, 4);

  const matchingServices = SERVICES_CATALOG.filter((svc) =>
    svc.relatedEquipmentSlugs.includes(equipment.slug)
  );
  const directServices =
    matchingServices.length > 0
      ? matchingServices
      : SERVICES_CATALOG.filter((svc) =>
          equipment.categoryId === 'domesticos'
            ? ['reparacao-electrodomesticos', 'manutencao-correctiva', 'instalacao-equipamentos'].includes(svc.slug)
            : equipment.categoryId === 'comerciais-industriais'
              ? ['assistencia-industrial', 'assistencia-comercial', 'manutencao-preventiva'].includes(svc.slug)
              : ['assistencia-eletronica', 'reparacao-placas', 'informatica-comercial'].includes(svc.slug)
        );

  return (
    <>
      <SEOHead
        title={equipment.seoTitle}
        description={equipment.seoDescription}
        path={`/equipamentos/${equipment.slug}`}
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-3">
            <Link to="/" className="hover:text-white">Início</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/equipamentos" className="hover:text-white">Equipamentos</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#F2B84B]">{equipment.name}</span>
          </div>
          <p className="text-xs font-medium text-[#F2B84B]">{equipment.categoryLabel}</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-1">{equipment.name}</h1>
          <p className="text-slate-200 mt-3 max-w-2xl leading-relaxed">
            {equipment.shortDescription}
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="lg:col-span-5">
            <SkeletonImage
              wrapperClassName="h-full min-h-[240px] rounded-xl bg-slate-100 border border-slate-200"
              src={resolveEquipmentImage(equipment, settings)}
              alt={equipment.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[#0B1F3A]">Descrição técnica</h2>
              <p className="text-slate-600 leading-relaxed">{equipment.detailedDescription}</p>

              <div className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 flex items-start gap-3">
                <Info className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>Nota técnica importante:</strong> A reparabilidade e disponibilidade de peças para uma marca ou modelo específico dependem sempre da avaliação técnica realizada pela equipa Ama Tec.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={`/agendamento?equipamento=${encodeURIComponent(equipment.slug)}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0B1F3A] text-white text-sm font-bold hover:bg-[#123E68]"
              >
                Solicitar reparação
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                  `Olá Ama Tec, gostaria de solicitar assistência técnica para: ${equipment.name}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', `/equipamentos/${equipment.slug}`, equipment.slug)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#16A34A] text-white text-sm font-bold hover:bg-[#15803D]"
              >
                <MessageSquare className="w-4 h-4" />
                Consultar via WhatsApp
              </a>
              <Link
                to="/servicos"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-300 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50"
              >
                <Wrench className="w-4 h-4 text-[#123E68]" />
                Ver serviços relacionados
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Tipos e modelos abrangidos</h2>
            <ul className="space-y-2 text-sm text-slate-600">
              {equipment.coveredTypes.map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Problemas avaliados</h2>
            <ul className="space-y-2 text-sm text-slate-600">
              {equipment.commonProblems.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Serviços disponíveis</h2>
            <ul className="space-y-2 text-sm text-slate-600">
              {equipment.availableServices.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <p className="text-xs font-semibold text-[#0B1F3A]">Páginas de serviço recomendadas:</p>
              <div className="flex flex-col gap-1">
                {directServices.map((svc) => (
                  <Link
                    key={svc.slug}
                    to={`/servicos/${svc.slug}`}
                    className="text-xs font-semibold text-[#123E68] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{svc.title}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {siblings.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Outros equipamentos em {equipment.categoryLabel}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {siblings.map((s) => (
                <Link
                  key={s.slug}
                  to={`/equipamentos/${s.slug}`}
                  className="bg-white border border-slate-200 rounded-xl p-4 hover:border-[#123E68] flex items-center justify-between"
                >
                  <span className="text-sm font-semibold text-[#0B1F3A]">{s.name}</span>
                  <ArrowRight className="w-4 h-4 text-[#123E68] shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
