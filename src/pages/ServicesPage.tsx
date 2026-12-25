import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { getServiceFallbackImage, resolveServiceBannerImage } from '../lib/mediaHelpers';

export function ServicesPage() {
  const { settings, services, equipments } = useAppContext();
  const [queryText, setQueryText] = useState('');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!q) return services;
    return services.filter((svc) => {
      const hay = [
        svc.number,
        svc.title,
        svc.shortTitle,
        svc.intro,
        svc.coveredEquipments.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [services, queryText]);

  const countEquipmentsForService = (slug: string, relatedSlugs: string[]) => {
    const set = new Set<string>();
    for (const eq of equipments) {
      if (relatedSlugs.includes(eq.slug) || (eq.serviceSlugs || []).includes(slug)) {
        set.add(eq.slug);
      }
    }
    return set.size;
  };

  return (
    <>
      <SEOHead
        title="Serviços Técnicos — Reparação, Manutenção e Instalação | Ama Tec"
        description="Conheça todos os serviços da Ama Tec em Luanda: reparação de electrodomésticos, manutenção preventiva e correctiva, electrónica, placas e assistência industrial."
        path="/servicos"
      />

      <section className="bg-[#0B1F3A] text-white py-12 sm:py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#F2B84B] mb-2">
              Serviços Ama Tec · {services.length} Áreas Técnicas
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">
              Soluções técnicas para residências, comércio e indústria
            </h1>
            <p className="text-slate-300 mt-3 leading-relaxed">
              Cada serviço dispõe de página dedicada com banner, equipamentos abrangidos, galeria de trabalhos realizados, vídeos, prova social e agendamento directo.
            </p>
          </div>

          <Link
            to="/equipamentos"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold whitespace-nowrap w-fit transition-colors"
          >
            <span>Explorar {equipments.length} equipamentos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <p className="text-sm font-medium text-slate-600 tabular-nums">
            A apresentar <strong className="text-[#0B1F3A]">{filtered.length}</strong>{' '}
            {filtered.length === 1 ? 'serviço publicado' : 'serviços publicados'}
          </p>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar serviço (ex: placas, instalação)..."
              aria-label="Pesquisar serviço"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <p className="text-base font-bold text-[#0B1F3A]">
              {queryText.trim()
                ? `Nenhum serviço encontrado para "${queryText}"`
                : 'Sem serviços publicados de momento'}
            </p>
            <p className="text-sm text-slate-600">
              {queryText.trim()
                ? 'Experimente pesquisar outro termo ou limpe o filtro.'
                : 'Entre em contacto com a nossa equipa ou consulte novamente em breve.'}
            </p>
            {queryText.trim() && (
              <button
                type="button"
                onClick={() => setQueryText('')}
                className="mt-3 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                Limpar pesquisa
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {filtered.map((service) => {
              const linkedCount = countEquipmentsForService(
                service.slug,
                service.relatedEquipmentSlugs || []
              );
              return (
                <article
                  key={service.slug}
                  className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#123E68] transition-colors flex flex-col justify-between"
                >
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
                        Serviço Especializado
                        {linkedCount > 0 ? ` · ${linkedCount} equipamentos ligados` : ''}
                      </p>

                      <Link to={`/servicos/${service.slug}`} className="block">
                        <h2 className="text-xl font-bold text-[#0B1F3A] group-hover:text-[#123E68] transition-colors">
                          {service.title}
                        </h2>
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
                      <span>Abrir página do serviço</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>

                    <Link
                      to={`/agendamento?servico=${encodeURIComponent(service.slug)}`}
                      className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] whitespace-nowrap"
                    >
                      Agendar
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
