import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import { SocialShareKit } from '../../components/careers/SocialShareKit';
import {
  buildJobPostingJsonLd,
  isJobExpired,
  isJobPubliclyActive,
  OPPORTUNITY_TYPE_LABELS,
  WORK_SCHEDULE_LABELS,
} from '../../data/careers';
import { subscribePublicJobPostings } from '../../lib/erpService';
import type { JobPostingRecord } from '../../types/erp';

export function CareersJobDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [jobs, setJobs] = useState<JobPostingRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const unsub = subscribePublicJobPostings((list) => {
      setJobs(list);
      setLoaded(true);
    }, false);
    return () => unsub();
  }, []);

  const job = useMemo(
    () => jobs.find((j) => j.slug.toLowerCase() === slug.toLowerCase()) || null,
    [jobs, slug]
  );

  const active = job ? isJobPubliclyActive(job) : false;
  const expired = job ? isJobExpired(job) : false;

  if (!loaded) {
    return (
      <>
        <CareersSubnav />
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-16">
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
            A carregar detalhes da oportunidade...
          </div>
        </div>
      </>
    );
  }

  if (!job || !active) {
    return (
      <>
        <SEOHead
          title={
            job
              ? `Vaga Encerrada — ${job.title} | Ama Tec Carreiras`
              : 'Oportunidade não encontrada | Ama Tec Carreiras'
          }
          description="Esta oportunidade já foi encerrada ou não se encontra activa para novas candidaturas."
          path={`/carreiras/vaga/${slug}`}
          noindex={true}
        />
        <CareersSubnav />
        <section className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
            <p className="text-xs font-mono font-semibold text-amber-800">
              {job && expired ? `VAGA ENCERRADA · ${job.code}` : 'OPORTUNIDADE INDISPONÍVEL'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              {job
                ? `A vaga "${job.title}" encontra-se encerrada`
                : 'Oportunidade não encontrada ou encerrada'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Esta oportunidade já não aceita novas candidaturas. Pode consultar outras vagas actualmente publicadas ou enviar uma candidatura espontânea para o Banco de Talentos da Ama Tec.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <SmartLink
                to="/carreiras/vagas"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
              >
                <span>Ver vagas activas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </SmartLink>
              <SmartLink
                to="/carreiras/candidatura?tipo=candidatura-espontanea"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Enviar candidatura espontânea
              </SmartLink>
            </div>
          </div>
        </section>
      </>
    );
  }

  const oppLabel = OPPORTUNITY_TYPE_LABELS[job.opportunityType] || job.opportunityType;
  const scheduleLabel = WORK_SCHEDULE_LABELS[job.workSchedule] || job.workSchedule;
  const jsonLd = buildJobPostingJsonLd(job);

  return (
    <>
      <SEOHead
        title={`${job.title} (${job.code}) | Ama Tec Carreiras`}
        description={`${job.department} · ${job.location}. ${job.description.slice(0, 150)}`}
        path={`/carreiras/vaga/${job.slug}`}
        ogImage={job.ogImageUrl || '/src/assets/images/about_amatec_workshop_1796190589840.jpg'}
        jsonLd={jsonLd}
      />

      <CareersSubnav />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-4">
          <SmartLink
            to="/carreiras/vagas"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#F2B84B]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar às vagas e oportunidades</span>
          </SmartLink>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#F2B84B] font-medium tabular-nums">
            <span className="font-mono font-bold">{job.code}</span>
            <span aria-hidden="true">·</span>
            <span>{oppLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{scheduleLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{job.headcount > 1 ? `${job.headcount} vagas` : '1 vaga'}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-3xl">{job.title}</h1>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-300 pt-1 tabular-nums">
            <span>Área: {job.department}</span>
            <span>Local: {job.location}</span>
            <span>Candidaturas até: {job.closingDate || 'A definir'}</span>
          </div>

          <div className="pt-3">
            <SmartLink
              to={`/carreiras/candidatura/${job.slug}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-sm font-bold hover:bg-[#e5a93c] transition-colors"
            >
              <span>Candidatar-me a esta vaga</span>
              <ArrowRight className="w-4 h-4" />
            </SmartLink>
          </div>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Enquadramento e Missão da Função</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {job.responsibilities && job.responsibilities.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Responsabilidades Principais</h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {job.responsibilities.map((item, i) => (
                  <li key={`${i}-${item.slice(0, 18)}`} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements && job.requirements.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Requisitos Obrigatórios</h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {job.requirements.map((reqItem, i) => (
                  <li key={`${i}-${reqItem.slice(0, 18)}`} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#123E68] shrink-0 mt-0.5" />
                    <span>{reqItem}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(job.technicalSkills?.length || job.behavioralSkills?.length) ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {job.technicalSkills && job.technicalSkills.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#0B1F3A]">Competências Técnicas</h2>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {job.technicalSkills.map((sk) => (
                      <li key={sk} className="border-b border-slate-100 pb-1.5">
                        {sk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {job.behavioralSkills && job.behavioralSkills.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#0B1F3A]">Competências Comportamentais</h2>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {job.behavioralSkills.map((sk) => (
                      <li key={sk} className="border-b border-slate-100 pb-1.5">
                        {sk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}

          <SocialShareKit job={job} />
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A]">Ficha da Oportunidade</h2>
            <dl className="space-y-3 text-xs border-t border-slate-100 pt-3">
              <div>
                <dt className="text-slate-400">Código da Vaga</dt>
                <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums">{job.code}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Modalidade / Contrato</dt>
                <dd className="font-semibold text-[#0B1F3A]">
                  {oppLabel} · {scheduleLabel}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Escolaridade Mínima</dt>
                <dd className="font-semibold text-[#0B1F3A]">{job.educationLevel}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Experiência Solicitada</dt>
                <dd className="font-semibold text-[#0B1F3A]">{job.experienceLevel}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Número de Vagas</dt>
                <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums">{job.headcount}</dd>
              </div>
              {job.remunerationNote && (
                <div>
                  <dt className="text-slate-400">Condições / Subsídio</dt>
                  <dd className="font-semibold text-[#0B1F3A]">{job.remunerationNote}</dd>
                </div>
              )}
              <div>
                <dt className="text-slate-400">Prazo de Candidatura</dt>
                <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                  {job.closingDate || 'Contínuo'}
                </dd>
              </div>
            </dl>

            {job.requiredDocuments && job.requiredDocuments.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <p className="text-xs font-bold text-[#0B1F3A] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#123E68]" />
                  <span>Documentos exigidos</span>
                </p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {job.requiredDocuments.map((d) => (
                    <li key={d}>· {d}</li>
                  ))}
                </ul>
              </div>
            )}

            <SmartLink
              to={`/carreiras/candidatura/${job.slug}`}
              className="block w-full text-center px-5 py-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] transition-colors"
            >
              Candidatar-me agora
            </SmartLink>
          </div>
        </aside>
      </section>
    </>
  );
}
