import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { resolveEquipmentImage } from '../lib/mediaHelpers';
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_CATEGORIES,
  type EquipmentCategoryId,
} from '../data/catalog';

export function EquipmentCatalogPage() {
  const { settings } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('categoria') as EquipmentCategoryId | 'todos') || 'todos';
  const [category, setCategory] = useState<EquipmentCategoryId | 'todos'>(initialCat);
  const [queryText, setQueryText] = useState('');

  const handleCategoryChange = (next: EquipmentCategoryId | 'todos') => {
    setCategory(next);
    if (next === 'todos') {
      searchParams.delete('categoria');
    } else {
      searchParams.set('categoria', next);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return EQUIPMENT_CATALOG.filter((item) => {
      if (category !== 'todos' && item.categoryId !== category) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.shortDescription} ${item.categoryLabel} ${item.coveredTypes.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [category, queryText]);

  return (
    <>
      <SEOHead
        title="Catálogo Completo de Equipamentos | Ama Tec Luanda"
        description="Consulte os 33 equipamentos domésticos, comerciais, industriais e de electrónica/informática avaliados e reparados pela Ama Tec em Luanda."
        path="/equipamentos"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Catálogo Oficial Ama Tec · {EQUIPMENT_CATALOG.length} Equipamentos
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Equipamentos assistidos pela Ama Tec
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Pesquise por equipamento ou filtre por categoria. A disponibilidade de reparação e peças depende sempre da avaliação técnica prévia.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F8FB] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleCategoryChange('todos')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                category === 'todos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todos ({EQUIPMENT_CATALOG.length})
            </button>
            {EQUIPMENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar equipamento (ex: TV, POS, forno)..."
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
            <Link
              to="/agendamento"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
            >
              Solicitar avaliação no agendamento
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <div
                key={item.slug}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#123E68] transition-colors"
              >
                <div>
                  <Link to={`/equipamentos/${item.slug}`} className="block aspect-[4/3] bg-slate-100 overflow-hidden">
                    <SkeletonImage
                      wrapperClassName="w-full h-full"
                      src={resolveEquipmentImage(item, settings)}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </Link>
                  <div className="p-5">
                    <p className="text-xs text-slate-500">{item.categoryLabel}</p>
                    <Link to={`/equipamentos/${item.slug}`}>
                      <h2 className="text-lg font-bold text-[#0B1F3A] mt-1 hover:text-[#123E68]">
                        {item.name}
                      </h2>
                    </Link>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {item.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    to={`/equipamentos/${item.slug}`}
                    className="text-xs font-semibold text-[#123E68] hover:underline inline-flex items-center gap-1"
                  >
                    Ver página técnica
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to={`/agendamento?equipamento=${encodeURIComponent(item.slug)}`}
                    className="px-3.5 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] whitespace-nowrap"
                  >
                    Agendar
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
