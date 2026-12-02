import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { PortfolioCardsSkeleton, SkeletonImage } from '../components/Skeleton';
import { DEFAULT_PORTFOLIO_ITEMS } from '../data/defaultContent';
import { subscribePublicPortfolio } from '../lib/erpService';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { PortfolioItemRecord } from '../types/erp';

const PORTFOLIO_SWR_KEY = 'public_portfolio_all';

export function PortfolioPage() {
  const [items, setItems] = useState<PortfolioItemRecord[]>(() => {
    return readSwrCache<PortfolioItemRecord[]>(PORTFOLIO_SWR_KEY) || DEFAULT_PORTFOLIO_ITEMS;
  });
  const [loaded, setLoaded] = useState(() =>
    Boolean(readSwrCache<PortfolioItemRecord[]>(PORTFOLIO_SWR_KEY))
  );

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => setLoaded(true), 1200);
    const unsub = subscribePublicPortfolio((remote) => {
      if (remote.length > 0) {
        setItems(remote);
        writeSwrCache(PORTFOLIO_SWR_KEY, remote);
      }
      setLoaded(true);
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  return (
    <>
      <SEOHead
        title="Portfólio de Trabalhos Técnicos | Ama Tec Luanda"
        description="Registo de intervenções técnicas executadas pela Ama Tec em placas electrónicas, equipamentos industriais e sistemas comerciais sem exposição de dados privados."
        path="/portfolio"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">Trabalhos Documentados</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Portfólio técnico</h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Exemplos autorizados de intervenções técnicas com diagnóstico, acção executada e resultado obtido. Nunca divulgamos dados pessoais ou números de série de clientes.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-8">
        {!loaded ? (
          <PortfolioCardsSkeleton count={3} />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <article
              key={item.id || item.equipmentName}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
            >
              <SkeletonImage
                wrapperClassName="aspect-[4/3] bg-slate-100"
                src={item.imageUrl || '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg'}
                alt={item.equipmentName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    {item.brand || 'Ama Tec'} · {item.serviceDate}
                  </p>
                  <h2 className="text-lg font-bold text-[#0B1F3A]">{item.equipmentName}</h2>
                  <div className="space-y-2 text-sm text-slate-600">
                    <p>
                      <strong className="text-[#0B1F3A]">Problema identificado:</strong>{' '}
                      {item.problemIdentified}
                    </p>
                    <p>
                      <strong className="text-[#0B1F3A]">Intervenção executada:</strong>{' '}
                      {item.interventionExecuted}
                    </p>
                  </div>
                  {(item.beforeNote || item.afterNote) && (
                    <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="font-semibold text-slate-700">Antes</p>
                        <p className="text-slate-600 mt-0.5">{item.beforeNote}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                        <p className="font-semibold text-emerald-900">Depois</p>
                        <p className="text-emerald-800 mt-0.5">{item.afterNote}</p>
                      </div>
                    </div>
                  )}
                </div>

                <p className="pt-3 border-t border-slate-100 text-xs font-semibold text-[#123E68]">
                  Resultado: {item.resultSummary}
                </p>
              </div>
            </article>
          ))}
        </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0B1F3A]">Precisa de diagnóstico semelhante?</h2>
            <p className="text-sm text-slate-600 mt-1">
              Submeta o seu equipamento para avaliação técnica pela equipa Ama Tec.
            </p>
          </div>
          <Link
            to="/agendamento"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68]"
          >
            Agendar avaliação
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
