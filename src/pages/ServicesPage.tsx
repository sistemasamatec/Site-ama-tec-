import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Link2, Search, X } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { SocialBrandIcon } from '../components/SocialBrandIcons';
import {
  buildServicesJsonLd,
  resolveLegacyServiceCategoryId,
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
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\bair\s*freyer\b/g, 'air fryer')
    .replace(/\bairfryer\b/g, 'air fryer')
    .replace(/\bmicroondas\b/g, 'micro ondas')
    .replace(/\bnobreak\b/g, 'ups')
    .replace(/\bno\s+break\b/g, 'ups')
    .replace(/\s+/g, ' ');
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

function buildServiceTabPath(id: string): string {
  return `/servicos#${id}`;
}

export function ServicesPage() {
  const { settings, trackEvent } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const rawArea = searchParams.get('area') || searchParams.get('categoria');
  const [activeGroup, setActiveGroup] = useState<GroupFilter>(() => normalizeGroupParam(rawArea));
  const [queryText, setQueryText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hashId = location.hash.replace(/^#/, '').trim();
  const resolvedTabId = useMemo(
    () => (hashId ? resolveLegacyServiceCategoryId(hashId) : null),
    [hashId]
  );

  const activeTabCategory = useMemo(
    () => UNIFIED_SERVICE_CATEGORIES.find((cat) => cat.id === resolvedTabId) || null,
    [resolvedTabId]
  );

  useEffect(() => {
    setActiveGroup(normalizeGroupParam(searchParams.get('area') || searchParams.get('categoria')));
  }, [searchParams]);

  // Normalize old combined hashes (e.g. #micro-ondas-fornos-fritadeiras -> #micro-ondas) & scroll into view
  useEffect(() => {
    if (!hashId || !resolvedTabId) return;
    if (hashId !== resolvedTabId) {
      navigate(`/servicos#${resolvedTabId}`, { replace: true });
      return;
    }
    setActiveGroup('todos');
    setQueryText('');
    const timer = window.setTimeout(() => {
      const el = document.getElementById('servico-selecionado') || document.getElementById(resolvedTabId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hashId, resolvedTabId, navigate]);

  const handleGroupChange = (next: GroupFilter) => {
    setActiveGroup(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('categoria');
    if (next === 'todos') {
      nextParams.delete('area');
    } else {
      nextParams.set('area', next);
    }
    const qs = nextParams.toString();
    if (location.hash) {
      navigate(qs ? `/servicos?${qs}` : '/servicos', { replace: true });
    } else {
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleSelectTab = (e: React.MouseEvent<HTMLAnchorElement>, catId: string) => {
    e.preventDefault();
    setActiveGroup('todos');
    setQueryText('');
    navigate(buildServiceTabPath(catId));
  };

  const handleCopyTabLink = async (catId: string) => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/servicos#${catId}`
        : `https://amatec.ao/servicos#${catId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(catId);
      window.setTimeout(() => setCopiedId((prev) => (prev === catId ? null : prev)), 2200);
    } catch {
      // Clipboard indisponível em contextos restritos
    }
  };

  const normalizedQuery = normalizeText(queryText);

  const tabsForBar = useMemo(() => {
    if (activeGroup === 'todos') return UNIFIED_SERVICE_CATEGORIES;
    return UNIFIED_SERVICE_CATEGORIES.filter((cat) => cat.group === activeGroup);
  }, [activeGroup]);

  const filteredCategories = useMemo(() => {
    return UNIFIED_SERVICE_CATEGORIES.filter((cat) => {
      if (activeTabCategory && !normalizedQuery && activeGroup === 'todos') {
        if (cat.id === activeTabCategory.id) return false;
      }
      if (activeGroup !== 'todos' && cat.group !== activeGroup) return false;
      if (!normalizedQuery) return true;
      const hay = normalizeText(
        `${cat.number} ${cat.id} ${cat.title} ${cat.shortTitle} ${cat.groupLabel} ${cat.description} ${cat.coveredEquipments.join(' ')} ${cat.commonProblems.join(' ')} ${cat.legacySlugs.join(' ')}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [activeGroup, normalizedQuery, activeTabCategory]);

  const whatsappDigits = settings.whatsappNumber.replace(/[^0-9]/g, '') || '244930372597';

  return (
    <>
      <SEOHead
        title={
          activeTabCategory
            ? activeTabCategory.seoTitle
            : 'Serviços de Assistência Técnica em Luanda | Ama Tec'
        }
        description={
          activeTabCategory
            ? activeTabCategory.seoDescription
            : 'Todos os serviços da Ama Tec separados em abas individuais com link próprio em Luanda: televisores, máquinas de café, lavar roupa, secar roupa, lavar loiça, micro-ondas, fornos eléctricos, Air Fryer, fogões, placas de indução, liquidificadores, ferros, exaustores, cozinha industrial, aspiradores, ginásio, placas electrónicas, computadores, impressoras, balanças, POS, UPS, instalações eléctricas, lavandaria industrial, jardim, lavagem automóvel e manutenção.'
        }
        path={activeTabCategory ? `/servicos#${activeTabCategory.id}` : '/servicos'}
        jsonLd={buildServicesJsonLd()}
      />

      {/* Cabeçalho institucional */}
      <section className="bg-[#0B1F3A] text-white py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-semibold text-[#F2B84B] tabular-nums">
            Ama Tec Luanda · {UNIFIED_SERVICE_CATEGORIES.length} serviços separados em abas individuais
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl [text-wrap:balance]">
            Assistência técnica de equipamento electrónico
          </h1>
          <p className="text-slate-300 max-w-2xl leading-relaxed text-sm sm:text-base">
            Cada serviço tem a sua própria aba e link directo para partilha. Escolha o equipamento abaixo, fale por WhatsApp ou solicite orçamento integrado ao Ama Tec 365.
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
                activeGroup === 'todos' && !activeTabCategory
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
              placeholder="Pesquisar serviço (ex: Air Fryer, forno)..."
              aria-label="Pesquisar equipamento ou serviço"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
        </div>

        {/* Barra de abas individuais (cada aba com link próprio /servicos#<id>) */}
        {!normalizedQuery && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span className="font-semibold text-[#0B1F3A]">
                {activeTabCategory
                  ? `Aba seleccionada: ${activeTabCategory.number}. ${activeTabCategory.shortTitle}`
                  : `Escolha um serviço (${tabsForBar.length} abas com link próprio):`}
              </span>
              {activeTabCategory && (
                <button
                  type="button"
                  onClick={() => navigate('/servicos', { replace: true })}
                  className="text-[#123E68] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                >
                  Limpar selecção
                </button>
              )}
            </div>
            <nav
              role="tablist"
              aria-label="Abas individuais de serviços"
              className="flex gap-2 overflow-x-auto pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
            >
              {tabsForBar.map((cat) => {
                const isSelected = activeTabCategory?.id === cat.id;
                return (
                  <a
                    key={cat.id}
                    role="tab"
                    aria-selected={isSelected}
                    href={buildServiceTabPath(cat.id)}
                    onClick={(e) => handleSelectTab(e, cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white shadow-xs'
                        : 'bg-white border-slate-200 text-[#0B1F3A] hover:border-[#123E68] hover:text-[#123E68]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums ${
                        isSelected ? 'text-[#F2B84B]' : 'text-slate-400'
                      }`}
                    >
                      {cat.number}
                    </span>
                    <span>{cat.shortTitle}</span>
                  </a>
                );
              })}
            </nav>
          </div>
        )}

        {/* Painel em destaque quando uma aba individual está seleccionada */}
        {activeTabCategory && (
          <article
            id="servico-selecionado"
            role="tabpanel"
            aria-label={activeTabCategory.title}
            className="scroll-mt-24 bg-white border-2 border-[#0B1F3A] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm"
          >
            <div
              className={`lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] overflow-hidden ${
                activeTabCategory.imageFit === 'contain' ? 'bg-[#0B1F3A]' : 'bg-[#0B1F3A]'
              }`}
            >
              <SkeletonImage
                wrapperClassName="w-full h-full bg-[#0B1F3A]"
                src={activeTabCategory.imageUrl}
                fallbackSrc="/src/assets/images/hero_amatec_lab_1796190587336.jpg"
                fallbackTitle={activeTabCategory.shortTitle}
                alt={activeTabCategory.title}
                className={`w-full h-full ${
                  activeTabCategory.imageFit === 'contain'
                    ? 'object-contain p-2'
                    : 'object-cover'
                }`}
              />
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#123E68] tabular-nums">
                      Aba {activeTabCategory.number} · {activeTabCategory.groupLabel}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] leading-tight tracking-tight">
                      {activeTabCategory.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('/servicos', { replace: true })}
                    aria-label="Fechar destaque e ver todos os serviços"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] hover:border-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Ver todos</span>
                  </button>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {activeTabCategory.description}
                </p>

                {/* Link directo próprio da aba */}
                <div className="flex flex-wrap items-center gap-2 bg-[#F5F8FB] border border-slate-200 rounded-xl px-3.5 py-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Link desta aba:
                  </span>
                  <a
                    href={buildServiceTabPath(activeTabCategory.id)}
                    className="font-mono text-xs font-semibold text-[#123E68] hover:underline break-all"
                  >
                    /servicos#{activeTabCategory.id}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyTabLink(activeTabCategory.id)}
                    className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-[#0B1F3A] hover:border-[#123E68] cursor-pointer whitespace-nowrap"
                  >
                    {copiedId === activeTabCategory.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Copiar link</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      O que reparamos
                    </h3>
                    <ul className="space-y-1 text-xs text-slate-700 leading-relaxed">
                      {activeTabCategory.coveredEquipments.map((eq) => (
                        <li key={eq} className="flex items-start gap-2">
                          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#123E68] shrink-0 mt-1.5" />
                          <span>{eq}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Avarias frequentes
                    </h3>
                    <ul className="space-y-1 text-xs text-slate-700 leading-relaxed">
                      {activeTabCategory.commonProblems.map((prob) => (
                        <li key={prob} className="flex items-start gap-2">
                          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#F2B84B] shrink-0 mt-1.5" />
                          <span>{prob}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                <a
                  href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                    `Olá Ama Tec, gostaria de solicitar assistência técnica para: ${activeTabCategory.title}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', `/servicos#${activeTabCategory.id}`)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
                >
                  <SocialBrandIcon platform="WhatsApp" tone="current" className="w-4 h-4 shrink-0" />
                  <span>Falar no WhatsApp</span>
                </a>
                <Link
                  to={buildBookingUrl(activeTabCategory)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68] transition-colors"
                >
                  <span>Pedir orçamento</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </div>
          </article>
        )}

        {/* Grelha principal de todas as abas de serviços */}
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
          <div className="space-y-4">
            {activeTabCategory && !normalizedQuery && activeGroup === 'todos' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <h2 className="text-lg font-bold text-[#0B1F3A] tracking-tight">
                  Outros serviços disponíveis ({filteredCategories.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/servicos', { replace: true })}
                  className="text-xs font-semibold text-[#123E68] hover:underline cursor-pointer"
                >
                  Voltar à vista completa
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredCategories.map((cat) => {
              const waHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                `Olá Ama Tec, gostaria de solicitar assistência técnica para: ${cat.title}.`
              )}`;
              const isHighlighted = activeTabCategory?.id === cat.id;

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
                    <a
                      href={buildServiceTabPath(cat.id)}
                      onClick={(e) => handleSelectTab(e, cat.id)}
                      className={`block aspect-[16/10] overflow-hidden border-b border-slate-100 ${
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
                    </a>

                    <div className="p-6 space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-slate-500 tabular-nums">
                            <span className="font-mono font-semibold text-[#123E68]">{cat.number}.</span>{' '}
                            {cat.groupLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleCopyTabLink(cat.id)}
                            title={`Copiar link: /servicos#${cat.id}`}
                            aria-label={`Copiar link do serviço ${cat.shortTitle}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-[#0B1F3A] hover:border-[#123E68] cursor-pointer shrink-0"
                          >
                            {copiedId === cat.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-700" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Link2 className="w-3 h-3" />
                                <span>Link</span>
                              </>
                            )}
                          </button>
                        </div>

                        <h2
                          id={`svc-title-${cat.id}`}
                          className="text-lg font-bold text-[#0B1F3A] leading-snug tracking-tight"
                        >
                          <a
                            href={buildServiceTabPath(cat.id)}
                            onClick={(e) => handleSelectTab(e, cat.id)}
                            className="hover:text-[#123E68] transition-colors"
                          >
                            {cat.title}
                          </a>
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
          </div>
        )}

        {/* Rodapé de conversão */}
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight">
              Precisa de diagnóstico ou orçamento para outro equipamento?
            </h2>
            <p className="text-sm text-slate-300 max-w-xl">
              Não cobramos deslocação em Luanda. Envie a marca, modelo e descrição da avaria para receber atendimento técnico.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/agendamento"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#e5aa3b] transition-colors whitespace-nowrap"
            >
              <span>Solicitar assistência</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contactos"
              className="inline-flex items-center px-5 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Ver contactos
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
