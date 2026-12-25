import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { getCategoryFallbackImage, resolveEquipmentImage } from '../lib/mediaHelpers';
import { EQUIPMENT_CATEGORIES, type EquipmentCategoryId } from '../data/catalog';
import type { EquipmentItemRecord } from '../types/erp';

const SHORT_CATEGORY_LABELS: Record<EquipmentCategoryId, string> = {
  domesticos: 'Domésticos',
  'comerciais-industriais': 'Comerciais & Industriais',
  'eletronica-informatica': 'Electrónica & TI',
};

function EquipmentCard({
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
          to={`/equipamentos/${item.slug}`}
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
          <Link to={`/equipamentos/${item.slug}`} className="block">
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
          to={`/equipamentos/${item.slug}`}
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

export function EquipmentCatalogPage() {
  const { settings, services, equipments } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('categoria') as EquipmentCategoryId | 'todos') || 'todos';
  const [category, setCategory] = useState<EquipmentCategoryId | 'todos'>(initialCat);
  const [queryText, setQueryText] = useState('');

  const handleCategoryChange = (next: EquipmentCategoryId | 'todos') => {
    setCategory(next);
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'todos') {
      nextParams.delete('categoria');
    } else {
      nextParams.set('categoria', next);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<EquipmentCategoryId, number> = {
      domesticos: 0,
      'comerciais-industriais': 0,
      'eletronica-informatica': 0,
    };
    for (const item of equipments) {
      if (item.categoryId in counts) {
        counts[item.categoryId] += 1;
      }
    }
    return counts;
  }, [equipments]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return equipments.filter((item) => {
      if (category !== 'todos' && item.categoryId !== category) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.shortDescription} ${item.categoryLabel} ${item.coveredTypes.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [equipments, category, queryText]);

  const groupedByCategory = useMemo(() => {
    return EQUIPMENT_CATEGORIES.map((cat) => ({
      ...cat,
      items: filtered.filter((e) => e.categoryId === cat.id),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const showGrouped = category === 'todos' && !queryText.trim();

  return (
    <>
      <SEOHead
        title="Catálogo Completo de Equipamentos | Ama Tec Luanda"
        description="Consulte os equipamentos domésticos, comerciais, industriais e de electrónica/informática avaliados e reparados pela Ama Tec em Luanda."
        path="/equipamentos"
      />

      <section className="bg-[#0B1F3A] text-white py-12 sm:py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#F2B84B] mb-2">
              Catálogo Oficial Ama Tec · {equipments.length} Equipamentos
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">
              Equipamentos assistidos pela Ama Tec
            </h1>
            <p className="text-slate-300 mt-3 leading-relaxed">
              Organizados por categoria para facilitar a pesquisa. A reparabilidade e disponibilidade de peças dependem sempre da avaliação técnica prévia.
            </p>
          </div>

          <Link
            to="/servicos"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold whitespace-nowrap w-fit transition-colors"
          >
            <span>Ver {services.length} serviços técnicos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F8FB] p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => handleCategoryChange('todos')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                category === 'todos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todos ({equipments.length})
            </button>
            {EQUIPMENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {SHORT_CATEGORY_LABELS[cat.id]} ({categoryCounts[cat.id]})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar (ex: TV, POS, forno)..."
              aria-label="Pesquisar equipamento"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-base font-bold text-[#0B1F3A]">
              Nenhum equipamento encontrado para &ldquo;{queryText}&rdquo;
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Mesmo que não esteja listado aqui, pode enviar o pedido no formulário de agendamento para avaliação técnica.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {queryText.trim() && (
                <button
                  type="button"
                  onClick={() => setQueryText('')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                >
                  Limpar pesquisa
                </button>
              )}
              <Link
                to="/agendamento"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg hover:bg-[#123E68]"
              >
                Solicitar avaliação
              </Link>
            </div>
          </div>
        ) : showGrouped ? (
          <div className="space-y-14">
            {groupedByCategory.map((group) => (
              <section key={group.id} className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-medium text-[#123E68] tabular-nums">
                      Categoria · {group.items.length}{' '}
                      {group.items.length === 1 ? 'equipamento' : 'equipamentos'}
                    </p>
                    <h2 className="text-2xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
                      {group.label}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange(group.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A] w-fit whitespace-nowrap cursor-pointer"
                  >
                    <span>Ver apenas esta categoria</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                  {group.items.map((item) => (
                    <EquipmentCard key={item.slug} item={item} settings={settings} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-sm font-medium text-slate-600 tabular-nums">
              <strong className="text-[#0B1F3A]">{filtered.length}</strong>{' '}
              {filtered.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filtered.map((item) => (
                <EquipmentCard key={item.slug} item={item} settings={settings} />
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
