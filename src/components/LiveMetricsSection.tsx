import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  subscribePublicBlog,
  subscribePublicSocialProof,
  subscribePublicVideoGallery,
} from '../lib/erpService';
import { DEFAULT_BLOG_POSTS } from '../data/defaultContent';
import type { PublicMetricsSnapshot } from '../types/erp';

interface LiveMetricsSectionProps {
  portfolioCount: number;
  whatsappHref: string;
  onWhatsappClick: () => void;
}

const POLL_INTERVAL_MS = 30_000;

function formatNumberPt(value: number): string {
  return new Intl.NumberFormat('pt-AO').format(value);
}

function formatTimePt(iso: string | null): string {
  if (!iso) return 'A sincronizar...';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'A sincronizar...';
  return d.toLocaleTimeString('pt-AO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function LiveMetricsSection({
  portfolioCount,
  whatsappHref,
  onWhatsappClick,
}: LiveMetricsSectionProps) {
  const { services, equipments } = useAppContext();

  const [serverMetrics, setServerMetrics] = useState<PublicMetricsSnapshot | null>(null);
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [videosCount, setVideosCount] = useState<number>(0);
  const [socialProofCount, setSocialProofCount] = useState<number>(0);
  const [blogCount, setBlogCount] = useState<number>(DEFAULT_BLOG_POSTS.length);

  const fetchPublicMetrics = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch('/api/metrics/public', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        updatedAt?: string;
        metrics?: PublicMetricsSnapshot;
      };
      if (data.ok && data.metrics) {
        setServerMetrics(data.metrics);
        setLastUpdatedIso(data.updatedAt || new Date().toISOString());
      }
    } catch {
      // Silencioso se offline — preserva último valor sincronizado
    } finally {
      if (manual) {
        window.setTimeout(() => setRefreshing(false), 300);
      }
    }
  }, []);

  useEffect(() => {
    void fetchPublicMetrics(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchPublicMetrics(false);
      }
    }, POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchPublicMetrics(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchPublicMetrics]);

  useEffect(() => {
    const uVideos = subscribePublicVideoGallery((items) => {
      setVideosCount(items.length);
      setLastUpdatedIso(new Date().toISOString());
    });
    const uSocial = subscribePublicSocialProof((items) => {
      setSocialProofCount(items.length);
      setLastUpdatedIso(new Date().toISOString());
    });
    const uBlog = subscribePublicBlog((items) => {
      setBlogCount(items.length > 0 ? items.length : DEFAULT_BLOG_POSTS.length);
      setLastUpdatedIso(new Date().toISOString());
    });
    return () => {
      uVideos();
      uSocial();
      uBlog();
    };
  }, []);

  const uniqueEquipments = useMemo(() => {
    const svcSlugs = new Set(services.map((s) => s.slug));
    return equipments.filter((eq) => !svcSlugs.has(eq.slug));
  }, [services, equipments]);

  const categoryBreakdown = useMemo(() => {
    let domesticos = 0;
    let industriais = 0;
    let eletronica = 0;

    for (const eq of uniqueEquipments) {
      if (eq.categoryId === 'domesticos') domesticos += 1;
      else if (eq.categoryId === 'comerciais-industriais') industriais += 1;
      else if (eq.categoryId === 'eletronica-informatica') eletronica += 1;
    }

    const total = Math.max(1, domesticos + industriais + eletronica);
    return [
      {
        id: 'domesticos',
        label: 'Domésticos',
        count: domesticos,
        pct: Math.round((domesticos / total) * 100),
        barClass: 'bg-[#0B1F3A]',
        swatchClass: 'bg-[#0B1F3A]',
        to: '/servicos?area=domestica',
      },
      {
        id: 'comerciais-industriais',
        label: 'Comerciais & Industriais',
        count: industriais,
        pct: Math.round((industriais / total) * 100),
        barClass: 'bg-[#123E68]',
        swatchClass: 'bg-[#123E68]',
        to: '/servicos?area=industrial',
      },
      {
        id: 'eletronica-informatica',
        label: 'Electrónica & TI',
        count: eletronica,
        pct: Math.max(
          0,
          100 -
            Math.round((domesticos / total) * 100) -
            Math.round((industriais / total) * 100)
        ),
        barClass: 'bg-[#F2B84B]',
        swatchClass: 'bg-[#F2B84B]',
        to: '/servicos?area=comercial',
      },
    ];
  }, [uniqueEquipments]);

  const domesticCount = categoryBreakdown[0].count;
  const industrialCount = categoryBreakdown[1].count;
  const electronicsCount = categoryBreakdown[2].count;

  const publishedRecords = [
    {
      label: 'Intervenções documentadas',
      value: portfolioCount,
      to: '/portfolio',
    },
    {
      label: 'Vídeos técnicos',
      value: videosCount,
      to: '/portfolio?aba=videos',
    },
    {
      label: 'Provas sociais das redes',
      value: socialProofCount,
      to: '/portfolio?aba=prova-social',
    },
    {
      label: 'Artigos técnicos',
      value: blogCount,
      to: '/blog',
    },
  ];

  return (
    <section
      aria-labelledby="metricas-tempo-real-title"
      className="bg-white border-b border-slate-200 scroll-mt-24"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-10">
        {/* Cabeçalho da secção */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#123E68]">
              Indicadores em tempo real · Catálogo & Portal Ama Tec
            </p>
            <h2
              id="metricas-tempo-real-title"
              className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight"
            >
              Capacidade técnica e actividade do atendimento
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="tabular-nums">
              {lastUpdatedIso
                ? `Actualizado às ${formatTimePt(lastUpdatedIso)}`
                : 'A sincronizar...'}
            </span>
            <button
              type="button"
              onClick={() => void fetchPublicMetrics(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#123E68] ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        {/* Linha principal de 4 KPIs reais com divisórias finas */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200">
          <Link
            to="/servicos"
            className="group py-5 sm:py-6 pr-4 sm:pr-6 lg:pl-0 border-r border-b lg:border-b-0 border-slate-200 flex flex-col justify-between gap-2 hover:bg-slate-50/60 transition-colors"
          >
            <p className="text-xs font-semibold text-slate-500">Especialidades assistidas</p>
            <p className="text-3xl sm:text-4xl font-bold text-[#0B1F3A] tabular-nums tracking-tight">
              {formatNumberPt(uniqueEquipments.length)}
            </p>
            <p className="text-xs text-slate-600 tabular-nums">
              {domesticCount} dom. · {industrialCount} ind. · {electronicsCount} elec./TI
            </p>
          </Link>

          <Link
            to="/servicos"
            className="group py-5 sm:py-6 pl-4 sm:pl-6 lg:px-6 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between gap-2 hover:bg-slate-50/60 transition-colors"
          >
            <p className="text-xs font-semibold text-slate-500">Áreas de serviço</p>
            <p className="text-3xl sm:text-4xl font-bold text-[#0B1F3A] tabular-nums tracking-tight">
              {formatNumberPt(services.length)}
            </p>
            <p className="text-xs text-slate-600 inline-flex items-center gap-1 group-hover:text-[#123E68]">
              <span>Com agendamento directo</span>
              <ArrowRight className="w-3 h-3 shrink-0" />
            </p>
          </Link>

          <Link
            to="/agendamento"
            className="group py-5 sm:py-6 pr-4 sm:pr-6 lg:px-6 border-r border-slate-200 flex flex-col justify-between gap-2 hover:bg-slate-50/60 transition-colors"
          >
            <p className="text-xs font-semibold text-slate-500">Pedidos submetidos no site</p>
            <p className="text-3xl sm:text-4xl font-bold text-[#0B1F3A] tabular-nums tracking-tight">
              {serverMetrics ? formatNumberPt(serverMetrics.bookingSubmits) : '—'}
            </p>
            <p className="text-xs text-slate-600 inline-flex items-center gap-1 group-hover:text-[#123E68]">
              <span>Encaminhados para avaliação técnica</span>
              <ArrowRight className="w-3 h-3 shrink-0" />
            </p>
          </Link>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsappClick}
            className="group py-5 sm:py-6 pl-4 sm:pl-6 lg:pr-0 flex flex-col justify-between gap-2 hover:bg-slate-50/60 transition-colors"
          >
            <p className="text-xs font-semibold text-slate-500">Contactos via WhatsApp</p>
            <p className="text-3xl sm:text-4xl font-bold text-[#0B1F3A] tabular-nums tracking-tight">
              {serverMetrics ? formatNumberPt(serverMetrics.whatsappClicks) : '—'}
            </p>
            <p className="text-xs text-slate-600 inline-flex items-center gap-1 group-hover:text-[#16A34A]">
              <span>Iniciados directamente no portal</span>
              <ArrowRight className="w-3 h-3 shrink-0" />
            </p>
          </a>
        </div>

        {/* Linha secundária: Distribuição do catálogo + Acervo técnico publicado */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                Distribuição do catálogo por área técnica
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {uniqueEquipments.length} especialidades únicas
              </span>
            </div>

            <div
              className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100"
              role="img"
              aria-label={`Distribuição de serviços por equipamento: ${domesticCount} domésticos, ${industrialCount} comerciais e industriais, ${electronicsCount} electrónica e TI`}
            >
              {categoryBreakdown.map((seg) =>
                seg.count > 0 ? (
                  <div
                    key={seg.id}
                    className={`${seg.barClass} h-full transition-all duration-300`}
                    style={{ width: `${(seg.count / Math.max(1, uniqueEquipments.length)) * 100}%` }}
                  />
                ) : null
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              {categoryBreakdown.map((seg) => (
                <Link
                  key={seg.id}
                  to={seg.to}
                  className="group space-y-1 text-xs"
                >
                  <div className="flex items-center gap-2 text-slate-600">
                    <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${seg.swatchClass}`} />
                    <span className="truncate group-hover:text-[#0B1F3A]">{seg.label}</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B1F3A] tabular-nums pl-4.5">
                    {seg.count}{' '}
                    <span className="text-xs font-medium text-slate-500">({seg.pct}%)</span>
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4 lg:border-l lg:border-slate-200 lg:pl-8">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                Acervo técnico publicado
              </h3>
              {serverMetrics && (
                <span className="text-xs text-slate-500 tabular-nums">
                  {formatNumberPt(serverMetrics.totalPageViews)} visualizações ·{' '}
                  {formatNumberPt(serverMetrics.uniqueVisitors)} visitantes
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {publishedRecords.map((rec) => (
                <Link
                  key={rec.label}
                  to={rec.to}
                  className="group space-y-1 py-2 border-b border-slate-100 hover:border-[#123E68] transition-colors"
                >
                  <p className="text-2xl font-bold text-[#0B1F3A] tabular-nums group-hover:text-[#123E68]">
                    {formatNumberPt(rec.value)}
                  </p>
                  <p className="text-xs text-slate-600 leading-snug">{rec.label}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
