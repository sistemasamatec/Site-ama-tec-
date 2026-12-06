import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import { useAppContext } from '../../context/AppContext';
import { AMA_TEC_VALUES, CAREER_AREAS, CAREERS_BRAND } from '../../data/careers';
import { AMA_TEC_INFO, DEFAULT_SITE_SETTINGS } from '../../data/defaultContent';
import { isSafeImageUrl } from '../../lib/mediaHelpers';

export function CareersAboutPage() {
  const { settings } = useAppContext();
  const [useFallback1, setUseFallback1] = useState(false);
  const [useFallback2, setUseFallback2] = useState(false);
  const [img1Failed, setImg1Failed] = useState(false);
  const [img2Failed, setImg2Failed] = useState(false);

  const configuredWorkshopImg = isSafeImageUrl(settings.aboutImageUrl)
    ? settings.aboutImageUrl
    : DEFAULT_SITE_SETTINGS.aboutImageUrl;
  const configuredLabImg = isSafeImageUrl(settings.heroImageUrl)
    ? settings.heroImageUrl
    : DEFAULT_SITE_SETTINGS.heroImageUrl;

  const workshopImg =
    useFallback1 || !configuredWorkshopImg
      ? DEFAULT_SITE_SETTINGS.aboutImageUrl
      : configuredWorkshopImg;
  const labImg =
    useFallback2 || !configuredLabImg
      ? DEFAULT_SITE_SETTINGS.heroImageUrl
      : configuredLabImg;

  return (
    <>
      <SEOHead
        title="Quem Somos — Cultura e História desde 2019 | Ama Tec Carreiras"
        description="Conheça a história da Ama Tec desde 2019, a missão, valores técnicos e áreas de crescimento profissional em Angola."
        path="/carreiras/quem-somos"
        ogImage={workshopImg}
      />

      <CareersSubnav />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-semibold text-[#F2B84B]">
            Desde {CAREERS_BRAND.foundingYear} · NIF {AMA_TEC_INFO.nif}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl">
            Quem Somos — Engenharia de Assistência Técnica e Formação Profissional em Angola
          </h1>
          <p className="text-slate-300 max-w-2xl text-sm sm:text-base leading-relaxed">
            {CAREERS_BRAND.missionStatement}
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-14">
        {/* História & Missão */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 space-y-5 flex flex-col justify-center">
            <h2 className="text-2xl font-bold text-[#0B1F3A]">A nossa história desde 2019</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Fundada em 2019 em Luanda, a{' '}
              <strong className="text-[#0B1F3A]">{AMA_TEC_INFO.legalName}</strong> consolidou-se como unidade especializada em reparação, manutenção preventiva, instalações eléctricas e electrónica aplicada para particulares, unidades hoteleiras, supermercados, clínicas e indústrias.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Acreditamos que o sector técnico angolano exige rigor instrumental, ética comercial e transmissão estruturada de conhecimento. Por isso integrámos o portal Ama Tec Carreiras ao sistema operacional Ama Tec 365, garantindo processos transparentes desde a recepção do currículo até à avaliação em bancada.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                <p className="text-xs font-semibold text-[#123E68]">Visão</p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Ser uma referência nacional em assistência técnica multimarca, automação e desenvolvimento de novos talentos técnicos em Angola.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                <p className="text-xs font-semibold text-[#123E68]">Sede Operacional</p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {CAREERS_BRAND.location} — bancadas especializadas e coordenação de equipas de campo.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[220px] flex items-center justify-center">
              {!img1Failed ? (
                <img
                  src={workshopImg}
                  alt="Oficina técnica Ama Tec em Golf II"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!useFallback1 && configuredWorkshopImg !== DEFAULT_SITE_SETTINGS.aboutImageUrl) {
                      setUseFallback1(true);
                    } else {
                      setImg1Failed(true);
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-500 p-4 text-center">Oficina Ama Tec — Golf II</span>
              )}
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[220px] flex items-center justify-center">
              {!img2Failed ? (
                <img
                  src={labImg}
                  alt="Laboratório de electrónica e diagnóstico Ama Tec"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!useFallback2 && configuredLabImg !== DEFAULT_SITE_SETTINGS.heroImageUrl) {
                      setUseFallback2(true);
                    } else {
                      setImg2Failed(true);
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-500 p-4 text-center">Laboratório de Electrónica</span>
              )}
            </div>
          </div>
        </div>

        {/* Valores */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-[#0B1F3A]">Valores que orientam a equipa</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {AMA_TEC_VALUES.map((v, idx) => (
              <div key={v.title} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <span className="text-xs font-mono font-bold text-[#123E68] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="text-base font-bold text-[#0B1F3A]">{v.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Áreas e Desenvolvimento */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0B1F3A]">
                Áreas de actuação e desenvolvimento profissional
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Do técnico júnior ou estagiário ao especialista sénior em placas electrónicas e automação industrial.
              </p>
            </div>
            <SmartLink
              to="/carreiras/vagas"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <span>Ver vagas abertas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </SmartLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CAREER_AREAS.map((area) => (
              <div key={area.id} className="border-t border-slate-100 pt-3 space-y-1">
                <p className="text-sm font-bold text-[#0B1F3A]">{area.name}</p>
                <p className="text-xs text-slate-600">{area.summary}</p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-3">
            <SmartLink
              to="/carreiras/candidatura"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
            >
              <span>Submeter candidatura</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </SmartLink>
            <SmartLink
              to="/carreiras/estagios"
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
            >
              Conhecer programa de estágios
            </SmartLink>
          </div>
        </div>
      </section>
    </>
  );
}
