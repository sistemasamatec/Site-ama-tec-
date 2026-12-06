import { ArrowRight, CheckCircle2, GraduationCap } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import {
  CAREER_AREAS,
  INTERNSHIP_PROGRAM_INFO,
  RECRUITMENT_STEPS,
} from '../../data/careers';

export function CareersInternshipsPage() {
  const internshipAreas = CAREER_AREAS.filter((a) => a.acceptsInternship);

  return (
    <>
      <SEOHead
        title="Programa de Estágios Curriculares e Profissionais | Ama Tec Carreiras"
        description="Candidate-se a estágios curriculares e profissionais em electrónica, eletrotecnia, refrigeração, informática e gestão em Luanda."
        path="/carreiras/estagios"
      />

      <CareersSubnav />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-semibold text-[#F2B84B] inline-flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4" />
            <span>Formação Prática & Desenvolvimento Técnico</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl">
            Programa de Estágios Curriculares e Profissionais
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {INTERNSHIP_PROGRAM_INFO.partnerNote}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <SmartLink
              to="/carreiras/candidatura?tipo=estagio-curricular"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs sm:text-sm font-bold hover:bg-[#e5a93c] transition-colors"
            >
              <span>Candidatar a Estágio Curricular</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
            <SmartLink
              to="/carreiras/candidatura?tipo=estagio-profissional"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/30 bg-white/10 text-white text-xs sm:text-sm font-semibold hover:bg-white/20 transition-colors"
            >
              <span>Candidatar a Estágio Profissional</span>
            </SmartLink>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-12">
        {/* Modalidades */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="text-xs font-mono font-semibold text-[#123E68]">01 · Finalistas</p>
              <h2 className="text-xl font-bold text-[#0B1F3A]">
                {INTERNSHIP_PROGRAM_INFO.curricularTitle}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {INTERNSHIP_PROGRAM_INFO.curricularSummary}
              </p>
            </div>
            <SmartLink
              to="/carreiras/candidatura?tipo=estagio-curricular"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:text-[#0B1F3A]"
            >
              <span>Preencher candidatura curricular</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="text-xs font-mono font-semibold text-[#123E68]">02 · Recém-Formados</p>
              <h2 className="text-xl font-bold text-[#0B1F3A]">
                {INTERNSHIP_PROGRAM_INFO.professionalTitle}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {INTERNSHIP_PROGRAM_INFO.professionalSummary}
              </p>
            </div>
            <SmartLink
              to="/carreiras/candidatura?tipo=estagio-profissional"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:text-[#0B1F3A]"
            >
              <span>Preencher candidatura profissional</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
          </div>
        </div>

        {/* Requisitos & Documentos */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Instituições e Elegibilidade</h2>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {INTERNSHIP_PROGRAM_INFO.institutions.map((inst) => (
                <li key={inst} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                  <span>{inst}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Documentação Recomendada</h2>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {INTERNSHIP_PROGRAM_INFO.requiredDocs.map((docItem) => (
                <li key={docItem} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                  <span>{docItem}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Áreas disponíveis para estágio */}
        <div className="space-y-5">
          <h2 className="text-2xl font-bold text-[#0B1F3A]">
            Áreas disponíveis para acolhimento de estagiários
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {internshipAreas.map((area) => (
              <div
                key={area.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[#0B1F3A]">{area.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{area.summary}</p>
                </div>
                <SmartLink
                  to={`/carreiras/candidatura?tipo=estagio-profissional&area=${encodeURIComponent(area.name)}`}
                  className="text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A] inline-flex items-center gap-1"
                >
                  <span>Candidatar nesta área</span>
                  <ArrowRight className="w-3 h-3" />
                </SmartLink>
              </div>
            ))}
          </div>
        </div>

        {/* Processo */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <h2 className="text-xl font-bold text-[#0B1F3A]">Etapas de selecção e integração</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {RECRUITMENT_STEPS.map((st) => (
              <div key={st.step} className="border-t border-slate-200 pt-3 space-y-1">
                <span className="text-xs font-mono font-bold text-[#123E68] tabular-nums">{st.step}</span>
                <p className="text-xs font-bold text-[#0B1F3A]">{st.title}</p>
                <p className="text-[11px] text-slate-600 leading-relaxed">{st.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
