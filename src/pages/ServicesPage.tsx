import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import {
  getCategoryFallbackImage,
  getServiceFallbackImage,
  resolveEquipmentImage,
  resolveServiceBannerImage,
} from '../lib/mediaHelpers';
import type { ServicePageData } from '../data/services';
import type { EquipmentItemRecord } from '../types/erp';

type PillarId = 'domestica' | 'comercial' | 'industrial' | 'instalacoes';
type AreaFilter = 'todos' | PillarId;

interface PillarDef {
  id: PillarId;
  code: string;
  label: string;
  shortLabel: string;
  summary: string;
}

const SERVICE_PILLARS: PillarDef[] = [
  {
    id: 'domestica',
    code: 'A',
    label: 'Assistência doméstica',
    shortLabel: 'Doméstica',
    summary:
      'Reparação e diagnóstico de televisores, máquinas de lavar e secar, fornos, fogões, placas de indução, micro-ondas, máquinas de café, aspiradores e outros aparelhos residenciais.',
  },
  {
    id: 'comercial',
    code: 'B',
    label: 'Assistência comercial',
    shortLabel: 'Comercial',
    summary:
      'Apoio técnico para restaurantes, hotéis, lojas e escritórios: restauração, computadores, impressoras térmicas, balanças electrónicas, terminais POS, leitores e placas electrónicas.',
  },
  {
    id: 'industrial',
    code: 'C',
    label: 'Assistência industrial',
    shortLabel: 'Industrial',
    summary:
      'Equipamentos industriais, lavandaria industrial, sistemas de comando e controlo, manutenção preventiva, manutenção correctiva e diagnóstico técnico especializado.',
  },
  {
    id: 'instalacoes',
    code: 'D',
    label: 'Instalações',
    shortLabel: 'Instalações',
    summary:
      'Instalações eléctricas, montagem e configuração de equipamentos, substituição segura de componentes e testes completos de funcionamento.',
  },
];

const SERVICE_PILLAR_MAP: Record<string, PillarId> = {
  'reparacao-electrodomesticos': 'domestica',
  'informatica-comercial': 'comercial',
  'assistencia-eletronica': 'comercial',
  'reparacao-placas-eletronicas': 'comercial',
  'assistencia-industrial': 'industrial',
  'sistemas-comando': 'industrial',
  'manutencao-preventiva': 'industrial',
  'manutencao-correctiva': 'industrial',
  'instalacao-equipamentos': 'instalacoes',
  'instalacoes-eletricas': 'instalacoes',
};

const INDUSTRIAL_EQUIPMENT_SLUGS = new Set([
  'lavandaria-industrial',
  'maquinas-lavar-industrial',
  'secadoras-industriais',
  'eletronica-industrial',
  'sistemas-comando',
]);

function mapServiceToPillar(slug: string): PillarId {
  return SERVICE_PILLAR_MAP[slug] || 'comercial';
}

function mapEquipmentToPillar(eq: EquipmentItemRecord): PillarId {
  if (eq.categoryId === 'domesticos') return 'domestica';
  if (INDUSTRIAL_EQUIPMENT_SLUGS.has(eq.slug)) return 'industrial';
  return 'comercial';
}

function normalizeAreaParam(raw: string | null): AreaFilter {
  if (!raw) return 'todos';
  const v = raw.trim().toLowerCase();
  if (v === 'domestica' || v === 'domesticos') return 'domestica';
  if (v === 'comercial' || v === 'eletronica-informatica' || v === 'comerciais') return 'comercial';
  if (v === 'industrial' || v === 'comerciais-industriais' || v === 'manutencao') return 'industrial';
  if (v === 'instalacoes' || v === 'instalacao') return 'instalacoes';
  return 'todos';
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function ServiceAreaCard({
  service,
  linkedCount,
  settings,
}: {
  service: ServicePageData;
  linkedCount: number;
  settings: ReturnType<typeof useAppContext>['settings'];
}) {
  return (
    <article className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#123E68] transition-colors flex flex-col justify-between">
      <div>
        <Link
          to={`/servicos/${service.slug}`}
          className="block aspect-[16/9] bg-[#0B1F3A] overflow-hidden border-b border-slate-100"
        >
          <SkeletonImage
            wrapperClassName="w-full h-full"
            src={resolveServiceBannerImage(service, settings)}
            fallbackSrc={getServiceFallbackImage(service.slug)}
            fallbackTitle={service.title}
            smartFit
            alt={service.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        </Link>

        <div className="p-6 space-y-3">
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            <span className="font-mono font-semibold text-[#123E68]">
              {service.number}.
            </span>{' '}
            Serviço Técnico
            {linkedCount > 0 ? ` · ${linkedCount} especialidades` : ''}
          </p>

          <Link to={`/servicos/${service.slug}`} className="block">
            <h3 className="text-xl font-bold text-[#0B1F3A] group-hover:text-[#123E68] transition-colors">
              {service.title}
            </h3>
          </Link>

          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
            {service.intro}
          </p>

          {service.coveredEquipments.length > 0 && (
            <p className="text-xs text-slate-500 line-clamp-1 pt-1">
              Abrange: {service.coveredEquipments.slice(0, 3).join(' · ')}
            </p>
          )}
        </div>
      </div>

      <div className="px-6 pb-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <Link
          to={`/servicos/${service.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A] whitespace-nowrap"
        >
          <span>Ver serviço</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to={`/agendamento?servico=${encodeURIComponent(service.slug)}`}
          className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] whitespace-nowrap"
        >
          Solicitar assistência
        </Link>
      </div>
    </article>
  );
}

function EquipmentServiceCard({
  item,
  settings,
}: {
  item: EquipmentItemRecord;
  settings: ReturnType<typeof useAppContext>['settings'];
}) {
  return (
    <article className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#123E68] transition-colors">
      <div>
        <Link
          to={`/servicos/${item.slug}`}
          className="block aspect-[4/3] bg-[#0B1F3A] overflow-hidden border-b border-slate-100"
        >
          <SkeletonImage
            wrapperClassName="w-full h-full"
            src={resolveEquipmentImage(item, settings)}
            fallbackSrc={getCategoryFallbackImage(item.categoryId)}
            fallbackTitle={item.name}
            smartFit
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        </Link>

        <div className="p-5 space-y-2">
          <p className="text-xs text-slate-500">{item.categoryLabel}</p>
          <Link to={`/servicos/${item.slug}`} className="block">
            <h3 className="text-base font-bold text-[#0B1F3A] leading-snug group-hover:text-[#123E68] transition-colors line-clamp-2">
              {item.name}
            </h3>
          </Link>
          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
            {item.shortDescription}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
        <Link
          to={`/servicos/${item.slug}`}
          className="text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A] inline-flex items-center gap-1 whitespace-nowrap"
        >
          <span>Ver detalhes</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link
          to={`/agendamento?equipamento=${encodeURIComponent(item.slug)}`}
          className="px-3.5 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] whitespace-nowrap"
        >
          Agendar
        </Link>
      </div>
    </article>
  );
}

export function ServicesPage() {
  const { settings, services, equipments } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawArea = searchParams.get('area') || searchParams.get('categoria');
  const [area, setArea] = useState<AreaFilter>(() => normalizeAreaParam(rawArea));
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    setArea(normalizeAreaParam(searchParams.get('area') || searchParams.get('categoria')));
  }, [searchParams]);

  // Elimina duplicação: qualquer equipamento com o mesmo slug de um serviço principal fica representado apenas no serviço.
  const serviceSlugs = useMemo(() => new Set(services.map((s) => s.slug)), [services]);
  const uniqueEquipments = useMemo(
    () => equipments.filter((eq) => !serviceSlugs.has(eq.slug)),
    [equipments, serviceSlugs]
  );

  const handleAreaChange = (next: AreaFilter) => {
    setArea(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('categoria');
    if (next === 'todos') {
      nextParams.delete('area');
    } else {
      nextParams.set('area', next);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const countEquipmentsForService = (slug: string, relatedSlugs: string[]) => {
    const set = new Set<string>();
    for (const eq of uniqueEquipments) {
      if (relatedSlugs.includes(eq.slug) || (eq.serviceSlugs || []).includes(slug)) {
        set.add(eq.slug);
      }
    }
    return set.size;
  };

  const normalizedQuery = normalizeText(queryText);

  const pillarsData = useMemo(() => {
    return SERVICE_PILLARS.map((pillar) => {
      const allPillarServices = services.filter((s) => mapServiceToPillar(s.slug) === pillar.id);
      const allPillarEquipments = uniqueEquipments.filter((e) => mapEquipmentToPillar(e) === pillar.id);

      const matchedServices = allPillarServices.filter((svc) => {
        if (!normalizedQuery) return true;
        return normalizeText(
          `${svc.number} ${svc.title} ${svc.shortTitle} ${svc.intro} ${svc.coveredEquipments.join(' ')}`
        ).includes(normalizedQuery);
      });

      const matchedEquipments = allPillarEquipments.filter((item) => {
        if (!normalizedQuery) return true;
        return normalizeText(
          `${item.name} ${item.shortDescription} ${item.categoryLabel} ${item.coveredTypes.join(' ')}`
        ).includes(normalizedQuery);
      });

      return {
        ...pillar,
        totalCount: allPillarServices.length + allPillarEquipments.length,
        services: matchedServices,
        equipments: matchedEquipments,
      };
    });
  }, [services, uniqueEquipments, normalizedQuery]);

  const visiblePillars = useMemo(
    () =>
      pillarsData.filter(
        (p) => (area === 'todos' || p.id === area) && p.services.length + p.equipments.length > 0
      ),
    [pillarsData, area]
  );

  const totalUniqueItems = services.length + uniqueEquipments.length;
  const totalResults = visiblePillars.reduce(
    (sum, p) => sum + p.services.length + p.equipments.length,
    0
  );

  return (
    <>
      <SEOHead
        title="Serviços Técnicos — Doméstica, Comercial, Industrial e Instalações | Ama Tec"
        description="Assistência técnica organizada em 4 áreas em Luanda: doméstica, comercial, industrial e instalações. Não cobramos deslocação."
        path="/servicos"
      />

      <section className="bg-[#0B1F3A] text-white py-12 sm:py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-semibold text-[#F2B84B] tabular-nums">
            Serviços Ama Tec · 4 categorias · {totalUniqueItems} páginas técnicas dedicadas
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl [text-wrap:balance]">
            Assistência técnica doméstica, comercial, industrial e instalações
          </h1>
          <p className="text-slate-300 max-w-2xl leading-relaxed">
            Seleccione a categoria ou pesquise pelo equipamento para consultar problemas abrangidos, processo de intervenção, fotografias de trabalhos realizados e solicitar assistência.
          </p>
          <p className="text-xs font-semibold text-white/90 pt-1">
            Política comercial: <span className="text-[#F2B84B]">não cobramos deslocação</span> · Orçamento apresentado antes da execução.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Barra única de filtros e pesquisa */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F8FB] p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => handleAreaChange('todos')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                area === 'todos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todos ({totalUniqueItems})
            </button>
            {pillarsData.map((pillar) => (
              <button
                key={pillar.id}
                type="button"
                onClick={() => handleAreaChange(pillar.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  area === pillar.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {pillar.code}. {pillar.shortLabel} ({pillar.totalCount})
              </button>
            ))}
          </div>

          <div className="relative w-full xl:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar serviço ou equipamento..."
              aria-label="Pesquisar serviço ou equipamento"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
        </div>

        {totalResults === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <p className="text-base font-bold text-[#0B1F3A]">
              {queryText.trim()
                ? `Nenhum serviço encontrado para "${queryText}"`
                : 'Sem serviços publicados para este filtro'}
            </p>
            <p className="text-sm text-slate-600">
              Mesmo que o equipamento não esteja listado, pode solicitar uma avaliação técnica no agendamento.
            </p>
            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              {(queryText.trim() || area !== 'todos') && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryText('');
                    handleAreaChange('todos');
                  }}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}
              <Link
                to="/agendamento"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
              >
                Solicitar assistência
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-16">
            {visiblePillars.map((pillar) => (
              <section key={pillar.id} id={`area-${pillar.id}`} className="space-y-8 scroll-mt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="space-y-1 max-w-2xl">
                    <p className="text-xs font-mono font-semibold text-[#123E68] tabular-nums">
                      Categoria {pillar.code} · {pillar.services.length + pillar.equipments.length}{' '}
                      {pillar.services.length + pillar.equipments.length === 1 ? 'item' : 'itens'}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
                      {pillar.label}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{pillar.summary}</p>
                  </div>
                  {area === 'todos' && !normalizedQuery && (
                    <button
                      type="button"
                      onClick={() => handleAreaChange(pillar.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A] w-fit whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <span>Ver só {pillar.shortLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {pillar.services.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    {pillar.services.map((service) => (
                      <ServiceAreaCard
                        key={service.slug}
                        service={service}
                        linkedCount={countEquipmentsForService(
                          service.slug,
                          service.relatedEquipmentSlugs || []
                        )}
                        settings={settings}
                      />
                    ))}
                  </div>
                )}

                {pillar.equipments.length > 0 && (
                  <div className="space-y-4">
                    {pillar.services.length > 0 && (
                      <h3 className="text-sm font-bold text-[#0B1F3A] pt-1">
                        Especialidades por equipamento — {pillar.shortLabel} ({pillar.equipments.length})
                      </h3>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                      {pillar.equipments.map((item) => (
                        <EquipmentServiceCard key={item.slug} item={item} settings={settings} />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>
        )}

        {/* Rodapé de conversão */}
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight">
              Não encontrou o seu equipamento listado?
            </h2>
            <p className="text-sm text-slate-300">
              Registe o pedido no agendamento indicando marca e avaria. Não cobramos deslocação em Luanda.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/faq"
              className="px-4 py-2.5 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10 whitespace-nowrap"
            >
              Perguntas frequentes
            </Link>
            <Link
              to="/agendamento"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e] whitespace-nowrap"
            >
              Pedir diagnóstico
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
