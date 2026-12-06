import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, RotateCcw, Search } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import { JobCard } from '../../components/careers/JobCard';
import {
  CAREER_AREAS,
  EDUCATION_LEVEL_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  isJobPubliclyActive,
} from '../../data/careers';
import { subscribePublicJobPostings } from '../../lib/erpService';
import type { JobPostingRecord } from '../../types/erp';

type CategoryTab =
  | 'todas'
  | 'emprego'
  | 'estagio-curricular'
  | 'estagio-profissional'
  | 'tempo-integral'
  | 'tempo-parcial'
  | 'candidatura-espontanea';

const CATEGORY_TABS: Array<{ id: CategoryTab; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'emprego', label: 'Emprego' },
  { id: 'estagio-curricular', label: 'Estágio Curricular' },
  { id: 'estagio-profissional', label: 'Estágio Profissional' },
  { id: 'tempo-integral', label: 'Tempo Integral' },
  { id: 'tempo-parcial', label: 'Tempo Parcial' },
  { id: 'candidatura-espontanea', label: 'Candidatura Espontânea' },
];

export function CareersJobsPage() {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState<JobPostingRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [categoryTab, setCategoryTab] = useState<CategoryTab>('todas');
  const [keyword, setKeyword] = useState('');
  const [areaFilter, setAreaFilter] = useState(() => searchParams.get('area') || '');
  const [locationFilter, setLocationFilter] = useState('');
  const [educationFilter, setEducationFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [recencyFilter, setRecencyFilter] = useState<'all' | '7d' | '30d'>('all');

  useEffect(() => {
    const unsub = subscribePublicJobPostings((list) => {
      setJobs(list);
      setLoaded(true);
    }, false);
    return () => unsub();
  }, []);

  const activeJobs = useMemo(() => jobs.filter((j) => isJobPubliclyActive(j)), [jobs]);

  const availableLocations = useMemo(() => {
    const set = new Set<string>(['Luanda', 'Kilamba-Kiaxi', 'Golf II']);
    activeJobs.forEach((j) => {
      if (j.location) set.add(j.location);
    });
    return Array.from(set);
  }, [activeJobs]);

  const filteredJobs = useMemo(() => {
    if (categoryTab === 'candidatura-espontanea') return [];
    const q = keyword.trim().toLowerCase();
    const nowMs = Date.now();

    return activeJobs.filter((job) => {
      if (categoryTab === 'emprego' && job.opportunityType !== 'emprego') return false;
      if (categoryTab === 'estagio-curricular' && job.opportunityType !== 'estagio-curricular') return false;
      if (categoryTab === 'estagio-profissional' && job.opportunityType !== 'estagio-profissional') return false;
      if (categoryTab === 'tempo-integral' && job.workSchedule !== 'tempo-integral') return false;
      if (categoryTab === 'tempo-parcial' && job.workSchedule !== 'tempo-parcial') return false;

      if (areaFilter && job.department.toLowerCase() !== areaFilter.toLowerCase()) return false;
      if (locationFilter && !job.location.toLowerCase().includes(locationFilter.toLowerCase())) return false;
      if (educationFilter && job.educationLevel.toLowerCase() !== educationFilter.toLowerCase()) return false;
      if (experienceFilter && job.experienceLevel.toLowerCase() !== experienceFilter.toLowerCase()) return false;

      if (recencyFilter !== 'all' && job.publishedAt) {
        const pubMs = Date.parse(job.publishedAt);
        if (Number.isFinite(pubMs)) {
          const days = (nowMs - pubMs) / (1000 * 60 * 60 * 24);
          if (recencyFilter === '7d' && days > 7) return false;
          if (recencyFilter === '30d' && days > 30) return false;
        }
      }

      if (q) {
        const hay = `${job.title} ${job.code} ${job.department} ${job.description} ${job.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeJobs,
    categoryTab,
    keyword,
    areaFilter,
    locationFilter,
    educationFilter,
    experienceFilter,
    recencyFilter,
  ]);

  const resetFilters = () => {
    setCategoryTab('todas');
    setKeyword('');
    setAreaFilter('');
    setLocationFilter('');
    setEducationFilter('');
    setExperienceFilter('');
    setRecencyFilter('all');
  };

  return (
    <>
      <SEOHead
        title="Vagas e Oportunidades | Ama Tec Carreiras"
        description="Consulte oportunidades de emprego, estágio curricular, estágio profissional ou envie uma candidatura espontânea para a Ama Tec."
        path="/carreiras/vagas"
      />

      <CareersSubnav />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-semibold text-[#F2B84B]">
            Oportunidades Publicadas & Banco de Talentos
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Vagas de Emprego, Estágios e Candidatura Espontânea
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Pesquise por especialidade, escolaridade, experiência ou modalidade. Todas as vagas exibidas nesta página são oportunidades reais geridas pelo departamento de RH no Ama Tec 365.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Abas de Categoria */}
        <div
          role="tablist"
          aria-label="Filtrar por modalidade de oportunidade"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl"
        >
          {CATEGORY_TABS.map((t) => {
            const active = categoryTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryTab(t.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A] hover:bg-[#F5F8FB]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Barra de Pesquisa + Filtros Avançados */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Pesquisar por título, código ou palavra-chave..."
                aria-label="Pesquisar vagas por palavra-chave"
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#123E68]"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filtrar por área de actuação"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Todas as áreas de actuação (12)</option>
                {CAREER_AREAS.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                aria-label="Filtrar por localização"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Todas as localizações</option>
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
            <select
              value={educationFilter}
              onChange={(e) => setEducationFilter(e.target.value)}
              aria-label="Filtrar por nível académico"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="">Qualquer nível académico</option>
              {EDUCATION_LEVEL_OPTIONS.map((edu) => (
                <option key={edu} value={edu}>
                  {edu}
                </option>
              ))}
            </select>

            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              aria-label="Filtrar por nível de experiência"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="">Qualquer experiência</option>
              {EXPERIENCE_LEVEL_OPTIONS.map((exp) => (
                <option key={exp} value={exp}>
                  {exp}
                </option>
              ))}
            </select>

            <select
              value={recencyFilter}
              onChange={(e) => setRecencyFilter(e.target.value as 'all' | '7d' | '30d')}
              aria-label="Filtrar por data de publicação"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">Qualquer data de publicação</option>
              <option value="7d">Publicadas nos últimos 7 dias</option>
              <option value="30d">Publicadas nos últimos 30 dias</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          </div>
        </div>

        {/* Resultados */}
        {categoryTab === 'candidatura-espontanea' ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">
              Candidatura Espontânea & Banco de Talentos Ama Tec
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              Mesmo que a sua especialidade não tenha vaga específica listada neste momento, pode enviar o seu currículo em PDF e seleccionar a sua área de actuação. Ao aceitar opcionalmente o Banco de Talentos, o seu perfil permanece disponível até 24 meses.
            </p>
            <SmartLink
              to={`/carreiras/candidatura?tipo=candidatura-espontanea${areaFilter ? `&area=${encodeURIComponent(areaFilter)}` : ''}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
            >
              <span>Iniciar candidatura espontânea</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
          </div>
        ) : !loaded ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
            A consultar oportunidades publicadas no portal...
          </div>
        ) : filteredJobs.length > 0 ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-500 tabular-nums">
              {filteredJobs.length === 1
                ? '1 oportunidade activa encontrada'
                : `${filteredJobs.length} oportunidades activas encontradas`}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredJobs.map((job) => (
                <JobCard key={job.id || job.slug} job={job} />
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Nenhuma vaga específica publicada corresponde à sua selecção actual
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              Não publicamos vagas fictícias no portal. Pode limpar os filtros para verificar outras modalidades ou submeter imediatamente uma candidatura espontânea / pedido de estágio para avaliação pela nossa equipa de Recursos Humanos.
            </p>
            <div className="flex flex-wrap gap-3">
              <SmartLink
                to={`/carreiras/candidatura?tipo=candidatura-espontanea${areaFilter ? `&area=${encodeURIComponent(areaFilter)}` : ''}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
              >
                <span>Enviar candidatura espontânea</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </SmartLink>
              <SmartLink
                to="/carreiras/estagios"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Ver programa de estágios
              </SmartLink>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
