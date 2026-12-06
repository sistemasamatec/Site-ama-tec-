import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, GraduationCap, Mail, MapPin, Search } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import { JobCard } from '../../components/careers/JobCard';
import { useAppContext } from '../../context/AppContext';
import {
  AMA_TEC_VALUES,
  CAREER_AREAS,
  CAREERS_BRAND,
  CAREERS_FAQS,
  isJobPubliclyActive,
  RECRUITMENT_STEPS,
} from '../../data/careers';
import { DEFAULT_SITE_SETTINGS } from '../../data/defaultContent';
import { subscribePublicJobPostings } from '../../lib/erpService';
import { isSafeImageUrl } from '../../lib/mediaHelpers';
import type { JobPostingRecord } from '../../types/erp';

export function CareersHomePage() {
  const { settings } = useAppContext();
  const [jobs, setJobs] = useState<JobPostingRecord[]>([]);
  const [jobsLoaded, setJobsLoaded] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [useFallbackHeroImg, setUseFallbackHeroImg] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    const unsub = subscribePublicJobPostings((list) => {
      setJobs(list);
      setJobsLoaded(true);
    }, false);
    return () => unsub();
  }, []);

  const activeJobs = useMemo(() => jobs.filter((j) => isJobPubliclyActive(j)), [jobs]);
  const configuredHeroPhoto = isSafeImageUrl(settings.aboutImageUrl)
    ? settings.aboutImageUrl
    : DEFAULT_SITE_SETTINGS.aboutImageUrl;
  const heroPhoto =
    useFallbackHeroImg || !configuredHeroPhoto
      ? DEFAULT_SITE_SETTINGS.aboutImageUrl
      : configuredHeroPhoto;

  return (
    <>
      <SEOHead
        title="AMA TEC CARREIRAS — Trabalhe Connosco | Luanda, Angola"
        description="Portal oficial de recrutamento, vagas de emprego e programa de estágios da Ama Tec em Luanda, Angola."
        path="/carreiras"
        ogImage={heroPhoto}
      />

      <CareersSubnav />

      {/* Hero Institucional */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        {!heroImgFailed && (
          <img
            src={heroPhoto}
            alt="Oficina técnica e laboratório da Ama Tec em Golf II, Luanda"
            referrerPolicy="no-referrer"
            onError={() => {
              if (!useFallbackHeroImg && configuredHeroPhoto !== DEFAULT_SITE_SETTINGS.aboutImageUrl) {
                setUseFallbackHeroImg(true);
              } else {
                setHeroImgFailed(true);
              }
            }}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1F3A]/95 via-[#0B1F3A]/85 to-[#0B1F3A]/70"
        />

        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs font-semibold text-[#F2B84B] tracking-wide">
              AMA TEC CARREIRAS · Trabalhe Connosco · Luanda, Angola
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1]">
              Construa carreira numa referência angolana em engenharia técnica e electrónica
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {CAREERS_BRAND.missionStatement}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <SmartLink
                to="/carreiras/vagas"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#e5a93c] transition-colors whitespace-nowrap"
              >
                <span>Ver oportunidades</span>
                <ArrowRight className="w-4 h-4" />
              </SmartLink>
              <SmartLink
                to="/carreiras/candidatura"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/30 bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                <span>Enviar currículo</span>
              </SmartLink>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 border-t border-white/15">
              <SmartLink
                to="/carreiras/estagios"
                className="inline-flex items-center gap-1.5 hover:text-[#F2B84B] transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-[#F2B84B]" />
                <span>Programa de Estágios Curriculares e Profissionais</span>
              </SmartLink>
              <SmartLink
                to="/carreiras/acompanhar"
                className="inline-flex items-center gap-1.5 hover:text-[#F2B84B] transition-colors"
              >
                <Search className="w-4 h-4 text-[#F2B84B]" />
                <span>Acompanhar Candidatura</span>
              </SmartLink>
            </div>
          </div>
        </div>
      </section>

      {/* Oportunidades Publicadas */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#123E68]">Recrutamento Oficial</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Oportunidades abertas neste momento
            </h2>
          </div>
          <SmartLink
            to="/carreiras/vagas"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:text-[#0B1F3A] whitespace-nowrap"
          >
            <span>Explorar catálogo de vagas</span>
            <ArrowRight className="w-4 h-4" />
          </SmartLink>
        </div>

        {!jobsLoaded ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
            A carregar oportunidades publicadas pelo departamento de Recursos Humanos...
          </div>
        ) : activeJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeJobs.slice(0, 6).map((job) => (
              <JobCard key={job.id || job.slug} job={job} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h3 className="text-lg font-bold text-[#0B1F3A]">
                Banco de Talentos e Candidatura Espontânea Activos
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                De momento não existem processos específicos listados como urgentes, mas os nossos departamentos técnicos e administrativos recebem continuamente candidaturas espontâneas e pedidos de estágio directamente no Ama Tec 365.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <SmartLink
                to="/carreiras/estagios"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 whitespace-nowrap"
              >
                Candidatar a estágio
              </SmartLink>
              <SmartLink
                to="/carreiras/candidatura?tipo=candidatura-espontanea"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] whitespace-nowrap"
              >
                <span>Enviar candidatura espontânea</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </SmartLink>
            </div>
          </div>
        )}
      </section>

      {/* 12 Áreas Profissionais */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#123E68]">Especialidades & Banco de Talentos</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Áreas de actuação profissional na Ama Tec
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Seleccione a sua área de especialidade técnica ou administrativa para enviar o currículo directamente para triagem do Ama Tec 365.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CAREER_AREAS.map((area, idx) => (
              <div
                key={area.id}
                className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 bg-[#F5F8FB]/60 hover:bg-white hover:border-[#123E68]/40 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#123E68] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>
                      {area.acceptsInternship ? 'Emprego · Estágio' : 'Emprego · Banco de Talentos'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B1F3A]">{area.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{area.summary}</p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200/80 text-xs">
                  <SmartLink
                    to={`/carreiras/vagas?area=${encodeURIComponent(area.name)}`}
                    className="font-medium text-slate-600 hover:text-[#0B1F3A]"
                  >
                    Filtrar vagas
                  </SmartLink>
                  <SmartLink
                    to={`/carreiras/candidatura?area=${encodeURIComponent(area.name)}`}
                    className="font-semibold text-[#123E68] hover:text-[#0B1F3A] inline-flex items-center gap-1"
                  >
                    <span>Candidatar</span>
                    <ArrowRight className="w-3 h-3" />
                  </SmartLink>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cultura, Valores e Programa de Estágios */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold text-[#123E68]">Desde 2019 em Angola</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Cultura técnica baseada em rigor, segurança e evolução contínua
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Na sede do Golf II em Luanda, reunimos bancadas de electrónica, assistência em frio, electrodomésticos, equipamentos industriais e informática comercial sob gestão digital integrada.
            </p>
            <SmartLink
              to="/carreiras/quem-somos"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:text-[#0B1F3A]"
            >
              <span>Conhecer a nossa história e cultura</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AMA_TEC_VALUES.map((val, idx) => (
              <div key={val.title} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <p className="text-xs font-mono font-semibold text-[#123E68] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="text-base font-bold text-[#0B1F3A]">{val.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{val.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Destaque Estágios */}
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-semibold text-[#F2B84B]">Formação Técnica & Futuro</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Programa de Estágios Curriculares e Profissionais
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Acolhemos finalistas de institutos médios politécnicos, centros acreditados e universidades para contacto directo com diagnóstico real em oficina e sistemas empresariais.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <SmartLink
              to="/carreiras/estagios"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#e5a93c] transition-colors whitespace-nowrap"
            >
              <span>Ver programa de estágios</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
            <SmartLink
              to="/carreiras/candidatura?tipo=estagio-curricular"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Candidatar a estágio curricular
            </SmartLink>
          </div>
        </div>
      </section>

      {/* Processo de Recrutamento em 5 Etapas */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#123E68]">Transparência no Processo</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Como decorre o processo selectivo na Ama Tec
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {RECRUITMENT_STEPS.map((st) => (
              <div key={st.step} className="border border-slate-200 rounded-xl p-5 space-y-2 bg-[#F5F8FB]/50">
                <p className="text-xs font-mono font-bold text-[#123E68] tabular-nums">{st.step}</p>
                <h3 className="text-sm font-bold text-[#0B1F3A]">{st.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{st.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Perguntas Frequentes + Contacto RH */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl font-bold text-[#0B1F3A]">Perguntas frequentes sobre recrutamento</h2>
          <div className="space-y-2.5">
            {CAREERS_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#0B1F3A]">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#123E68]">Recursos Humanos Ama Tec</p>
              <h3 className="text-lg font-bold text-[#0B1F3A]">Contacto Institucional de RH</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tem dúvidas sobre documentos de estágio, parcerias com escolas ou acompanhamento da sua candidatura?
              </p>
            </div>

            <div className="space-y-3 text-xs text-slate-700 pt-2 border-t border-slate-100">
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#123E68] shrink-0" />
                <a href={`mailto:${CAREERS_BRAND.email}`} className="font-semibold hover:underline">
                  {CAREERS_BRAND.email}
                </a>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                <span>{CAREERS_BRAND.location}</span>
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <SmartLink
                to="/carreiras/acompanhar"
                className="w-full text-center px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] transition-colors"
              >
                Acompanhar candidatura existente
              </SmartLink>
              <SmartLink
                to="/politica-de-privacidade"
                className="text-center text-xs text-slate-500 hover:text-[#0B1F3A] underline"
              >
                Consultar Política de Privacidade e Banco de Talentos
              </SmartLink>
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
