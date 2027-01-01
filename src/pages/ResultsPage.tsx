import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { ResultsCasesSkeleton } from '../components/Skeleton';
import { AMA_TEC_INFO, DEFAULT_PORTFOLIO_ITEMS } from '../data/defaultContent';
import { subscribePublicPortfolio } from '../lib/erpService';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { PortfolioItemRecord } from '../types/erp';

const RESULTS_PORTFOLIO_SWR_KEY = 'public_portfolio_all';

export function ResultsPage() {
  const [cases, setCases] = useState<PortfolioItemRecord[]>(() => {
    return readSwrCache<PortfolioItemRecord[]>(RESULTS_PORTFOLIO_SWR_KEY) || DEFAULT_PORTFOLIO_ITEMS;
  });
  const [loaded, setLoaded] = useState(() =>
    Boolean(readSwrCache<PortfolioItemRecord[]>(RESULTS_PORTFOLIO_SWR_KEY))
  );

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => setLoaded(true), 1200);
    const unsub = subscribePublicPortfolio((remote) => {
      if (remote.length > 0) {
        setCases(remote);
        writeSwrCache(RESULTS_PORTFOLIO_SWR_KEY, remote);
      }
      setLoaded(true);
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  const pillars = [
    {
      title: 'Actuação técnica multidisciplinar',
      detail: 'Experiência acumulada em equipamentos domésticos, comerciais e industriais em Luanda.',
    },
    {
      title: 'Orçamento prévio obrigatório',
      detail: 'Nenhuma intervenção onerosa é executada sem aprovação expressa do cliente.',
    },
    {
      title: 'Rastreabilidade integral no ERP',
      detail: 'Cada assistência tem código único, histórico de intervenções e acompanhamento no Portal do Cliente.',
    },
  ];

  return (
    <>
      <SEOHead
        title="Resultados e Qualidade Técnica | Ama Tec Luanda"
        description="Resultados documentados, padrões operacionais e histórico técnico da Ama Tec em Luanda."
        path="/resultados"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Credibilidade Baseada em Factos
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Resultados e compromissos de qualidade
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Na Ama Tec não utilizamos avaliações ou certificações fictícias. Apresentamos os nossos padrões reais de atendimento e casos técnicos documentados.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((p) => (
            <div key={p.title} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
              <Check className="w-5 h-5 text-[#16A34A]" />
              <h2 className="text-lg font-bold text-[#0B1F3A]">{p.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{p.detail}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[#0B1F3A]">Casos técnicos verificados</h2>
              <p className="text-sm text-slate-600">
                Resumo de intervenções reais aprovadas para publicação pela equipa Ama Tec.
              </p>
            </div>
            <Link to="/portfolio" className="text-sm font-semibold text-[#123E68] hover:underline">
              Ver portfólio completo
            </Link>
          </div>

          {!loaded ? (
            <ResultsCasesSkeleton count={3} />
          ) : (
          <div className="divide-y divide-slate-200">
            {cases.map((c) => (
              <div key={c.id || c.equipmentName} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">
                    {c.brand || 'Ama Tec'} · {c.serviceDate}
                  </p>
                  <h3 className="text-base font-bold text-[#0B1F3A]">{c.equipmentName}</h3>
                  <p className="text-sm text-slate-600">{c.interventionExecuted}</p>
                </div>
                <p className="text-xs font-semibold text-[#123E68] md:max-w-xs md:text-right">
                  {c.resultSummary}
                </p>
              </div>
            ))}
          </div>
          )}
        </div>

        <div className="bg-[#0B1F3A] text-white rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#F2B84B]">{AMA_TEC_INFO.legalName}</p>
            <h2 className="text-xl font-bold mt-1">
              Solicite uma avaliação técnica transparente para o seu equipamento
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Não cobramos deslocação em Luanda. Orçamento apresentado antes da execução.
            </p>
          </div>
          <Link
            to="/agendamento"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#eab03e] whitespace-nowrap"
          >
            Agendar agora
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
