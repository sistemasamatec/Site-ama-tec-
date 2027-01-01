import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { SocialBrandIcon } from '../components/SocialBrandIcons';
import {
  buildServicesJsonLd,
  SERVICE_GROUPS,
  UNIFIED_SERVICE_CATEGORIES,
  type ServiceGroupId,
  type UnifiedServiceCategory,
} from '../data/serviceCategories';
import { useAppContext } from '../context/AppContext';

type GroupFilter = 'todos' | ServiceGroupId;

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeGroupParam(raw: string | null): GroupFilter {
  if (!raw) return 'todos';
  const v = normalizeText(raw);
  if (v === 'domestica' || v === 'domesticos') return 'domestica';
  if (v === 'comercial' || v === 'comerciais' || v === 'eletronica-informatica') return 'comercial';
  if (v === 'industrial' || v === 'comerciais-industriais' || v === 'manutencao') return 'industrial';
  if (v === 'instalacoes' || v === 'instalacao') return 'instalacoes';
  return 'todos';
}

function buildBookingUrl(category: UnifiedServiceCategory): string {
  const params = new URLSearchParams();
  if (category.defaultBookingService) {
    params.set('servico', category.defaultBookingService);
  }
  if (category.defaultBookingEquipment) {
    params.set('equipamento', category.defaultBookingEquipment);
  }
  const qs = params.toString();
  return qs ? `/agendamento?${qs}` : '/agendamento';
}

export function ServicesPage() {
  const { settings, trackEvent } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const rawArea = searchParams.get('area') || searchParams.get('categoria');
  const [activeGroup, setActiveGroup] = useState<GroupFilter>(() => normalizeGroupParam(rawArea));
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    setActiveGroup(normalizeGroupParam(searchParams.get('area') || searchParams.get('categoria')));
  }, [searchParams]);

  // Smoothly scroll to category anchor when navigating from Home, Search, or 301 redirect
  useEffect(() => {
    const hashId = location.hash.replace(/^#/, '').trim();
    if (!hashId) return;
    const targetExists = UNIFIED_SERVICE_CATEGORIES.some((cat) => cat.id === hashId);
    if (!targetExists) return;
    setActiveGroup('todos');
    setQueryText('');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(hashId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const handleGroupChange = (next: GroupFilter) => {
    setActiveGroup(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('categoria');
    if (next === 'todos') {
      nextParams.delete('area');
    } else {
      nextParams.set('area', next);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const normalizedQuery = normalizeText(queryText);

  const filteredCategories = useMemo(() => {
    return UNIFIED_SERVICE_CATEGORIES.filter((cat) => {
      if (activeGroup !== 'todos' && cat.group !== activeGroup) return false;
      if (!normalizedQuery) return true;
      const hay = normalizeText(
        `${cat.number} ${cat.title} ${cat.shortTitle} ${cat.groupLabel} ${cat.description} ${cat.coveredEquipments.join(' ')} ${cat.commonProblems.join(' ')}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [activeGroup, normalizedQuery]);

  const whatsappDigits = settings.whatsappNumber.replace(/[^0-9]/g, '') || '244930372597';

  return (
    <>
      <SEOHead
        title="Serviços de Assistência Técnica em Luanda | Ama Tec"
        description="Todos os serviços da Ama Tec numa única página: reparação de televisores, máquinas de café, lavar e secar, micro-ondas, exaustores, aspiradores, ginásio, electrónica, computadores, UPS, instalações eléctricas e manutenção."
        path="/servicos"
        jsonLd={buildServicesJsonLd()}
      />

      {/* Cabeçalho institucional */}
      <section className="bg-[#0B1F3A] text-white py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-semibold text-[#F2B84B] tabular-nums">
            Ama Tec Luanda · {UNIFIED_SERVICE_CATEGORIES.length} áreas de assistência técnica
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl [text-wrap:balance]">
            Assistência técnica de equipamento electrónico
          </h1>
          <p className="text-slate-300 max-w-2xl leading-relaxed text-sm sm:text-base">
            Consulte todos os nossos serviços organizados numa única página. Escolha a categoria, fale directamente por WhatsApp ou solicite orçamento com agendamento integrado ao Ama Tec 365.
          </p>
          <p className="text-xs font-semibold text-white/90 pt-1">
            Política comercial: <span className="text-[#F2B84B]">não cobramos deslocação em Luanda</span> · Orçamento apresentado antes da execução.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Filtros por área + pesquisa instantânea */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F8FB] p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => handleGroupChange('todos')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeGroup === 'todos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todos ({UNIFIED_SERVICE_CATEGORIES.length})
            </button>
            {SERVICE_GROUPS.map((group) => {
              const count = UNIFIED_SERVICE_CATEGORIES.filter((c) => c.group === group.id).length;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => handleGroupChange(group.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeGroup === group.id
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {group.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar equipamento ou serviço..."
              aria-label="Pesquisar equipamento ou serviço"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
        </div>

        {/* Navegação rápida por âncoras das 11 categorias */}
        {!normalizedQuery && activeGroup === 'todos' && (
          <nav
            aria-label="Categorias de serviços"
            className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
          >
            {UNIFIED_SERVICE_CATEGORIES.map((cat) => (
              <a
                key={cat.id}
                href={`#${cat.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-[#0B1F3A] hover:border-[#123E68] hover:text-[#123E68] transition-colors whitespace-nowrap shrink-0"
              >
                <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums">
                  {cat.number}
                </span>
                <span>{cat.shortTitle}</span>
              </a>
            ))}
          </nav>
        )}

        {/* Grelha principal das 11 categorias */}
        {filteredCategories.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#0B1F3A]">
              Nenhum serviço encontrado para "{queryText}"
            </p>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Mesmo que o equipamento não esteja listado, a nossa equipa técnica pode avaliá-lo. Indique a marca e a avaria no pedido de assistência.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQueryText('');
                  handleGroupChange('todos');
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                Limpar pesquisa
              </button>
              <Link
                to="/agendamento"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
              >
                Solicitar assistência
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredCategories.map((cat) => {
              const waHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                `Olá Ama Tec, gostaria de solicitar assistência técnica para: ${cat.title}.`
              )}`;
              const isHighlighted = location.hash === `#${cat.id}`;

              return (
                <article
                  key={cat.id}
                  id={cat.id}
                  aria-labelledby={`svc-title-${cat.id}`}
                  className={`scroll-mt-24 bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-colors ${
                    isHighlighted
                      ? 'border-[#0B1F3A] ring-2 ring-[#F2B84B]/80'
                      : 'border-slate-200 hover:border-[#123E68]'
                  }`}
                >
                  <div>
                    <div
                      className={`aspect-[16/10] overflow-hidden border-b border-slate-100 ${
                        cat.imageFit === 'contain' ? 'bg-[#082B64]/5 p-1' : 'bg-[#0B1F3A]'
                      }`}
                    >
                      <SkeletonImage
                        wrapperClassName="w-full h-full"
                        src={cat.imageUrl}
                        fallbackSrc="/src/assets/images/hero_amatec_lab_1796190587336.jpg"
                        fallbackTitle={cat.shortTitle}
                        alt={cat.title}
                        loading="lazy"
                        className={`w-full h-full ${
                          cat.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    </div>

                    <div className="p-6 space-y-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                          <span className="font-mono font-semibold text-[#123E68]">{cat.number}.</span>{' '}
                          {cat.groupLabel}
                        </p>
                        <h2
                          id={`svc-title-${cat.id}`}
                          className="text-lg font-bold text-[#0B1F3A] leading-snug tracking-tight"
                        >
                          {cat.title}
                        </h2>
                        <p className="text-sm text-slate-600 leading-relaxed">{cat.description}</p>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Equipamentos abrangidos
                        </h3>
                        <ul className="space-y-1 text-xs text-slate-700 leading-relaxed">
                          {cat.coveredEquipments.map((eq) => (
                            <li key={eq} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-[#123E68] shrink-0 mt-1.5"
                              />
                              <span>{eq}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('whatsapp_click', `/servicos#${cat.id}`)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors whitespace-nowrap sm:flex-1"
                    >
                      <SocialBrandIcon platform="WhatsApp" tone="current" className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                    <Link
                      to={buildBookingUrl(cat)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] transition-colors whitespace-nowrap sm:flex-[1.3]"
                    >
                      <span>Pedir orçamento</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Rodapé de conversão */}
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight">
              Precisa de diagnóstico ou orçamento para outro equipamento?
            </h2>
            <p className="text-sm text-slate-300">
              Registe o seu pedido no formulário integrado ao Ama Tec 365. Não cobramos deslocação em Luanda.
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
              Agendar assistência
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
