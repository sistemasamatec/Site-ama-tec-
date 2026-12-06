import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { TurnstileWidget } from '../../components/TurnstileWidget';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import { ActionSaveButton } from '../../components/ActionFeedback';
import { useToast } from '../../context/ToastContext';
import {
  CAREER_AREAS,
  CAREERS_BRAND,
  EDUCATION_LEVEL_OPTIONS,
  isJobPubliclyActive,
  OPPORTUNITY_TYPE_LABELS,
} from '../../data/careers';
import { subscribePublicJobPostings } from '../../lib/erpService';
import type {
  CareerDocumentAttachment,
  CareerExperienceEntry,
  CareerOpportunityType,
  JobPostingRecord,
} from '../../types/erp';

const STEP_TITLES = [
  'Dados Pessoais',
  'Formação Académica',
  'Experiência Profissional',
  'Competências & Perfil',
  'Documentação (CV PDF)',
  'Privacidade & Segurança',
  'Revisão & Envio',
] as const;

const TECHNICAL_SUGGESTIONS = [
  'Diagnóstico de placas electrónicas',
  'Soldadura SMD / micro-electrónica',
  'Refrigeração e AVAC',
  'Electricidade industrial / quadros',
  'Reparação de electrodomésticos',
  'Informática / redes / POS',
  'Leitura de esquemas eléctricos',
  'Manutenção preventiva',
  'Atendimento ao cliente',
];

const BEHAVIORAL_SUGGESTIONS = [
  'Rigor técnico e segurança',
  'Trabalho em equipa',
  'Comunicação clara',
  'Pontualidade e assiduidade',
  'Aprendizagem contínua',
  'Resolução de problemas',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler o ficheiro.'));
    reader.readAsDataURL(file);
  });
}

export function CareersApplyPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<JobPostingRecord[]>([]);
  const [jobsLoaded, setJobsLoaded] = useState(false);

  useEffect(() => {
    const unsub = subscribePublicJobPostings((list) => {
      setJobs(list);
      setJobsLoaded(true);
    }, false);
    return () => unsub();
  }, []);

  const targetJob = useMemo(() => {
    if (!slug) return null;
    return jobs.find((j) => j.slug.toLowerCase() === slug.toLowerCase()) || null;
  }, [jobs, slug]);

  const isTargetJobBlocked = Boolean(slug && jobsLoaded && (!targetJob || !isJobPubliclyActive(targetJob)));

  const queryKind = searchParams.get('tipo') as CareerOpportunityType | null;
  const queryArea = searchParams.get('area') || '';
  const channelSource = useMemo(() => {
    const src =
      searchParams.get('utm_source') ||
      searchParams.get('origem') ||
      searchParams.get('canal') ||
      'WEBSITE';
    return src.trim().slice(0, 60) || 'WEBSITE';
  }, [searchParams]);

  const [step, setStep] = useState(0);
  const formLoadedAtRef = useRef<number>(Date.now());
  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `cand_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );

  // Step 1: Pessoal & Enquadramento
  const [applicationKind, setApplicationKind] = useState<CareerOpportunityType>(() => {
    if (
      queryKind === 'emprego' ||
      queryKind === 'estagio-curricular' ||
      queryKind === 'estagio-profissional' ||
      queryKind === 'candidatura-espontanea'
    ) {
      return queryKind;
    }
    return slug ? 'emprego' : 'candidatura-espontanea';
  });
  const [interestArea, setInterestArea] = useState(
    queryArea || CAREER_AREAS[0]?.name || 'Técnicos de Electrónica'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [province, setProvince] = useState('Luanda');
  const [municipality, setMunicipality] = useState('Kilamba-Kiaxi');
  const [neighborhood, setNeighborhood] = useState('');
  const [linkedinOrPortfolio, setLinkedinOrPortfolio] = useState('');

  // Sincroniza área/tipo quando a vaga específica carrega do Firestore
  useEffect(() => {
    if (targetJob && isJobPubliclyActive(targetJob)) {
      setApplicationKind(targetJob.opportunityType);
      setInterestArea(targetJob.department || interestArea);
    }
  }, [targetJob, interestArea]);

  // Step 2: Formação
  const [educationLevel, setEducationLevel] = useState<string>(EDUCATION_LEVEL_OPTIONS[0]);
  const [courseOrField, setCourseOrField] = useState('');
  const [institution, setInstitution] = useState('');
  const [graduationStatus, setGraduationStatus] = useState<'concluido' | 'a-frequentar' | 'interrompido'>('concluido');
  const [graduationYear, setGraduationYear] = useState('2025');

  // Step 3: Experiência
  const [noPriorExperience, setNoPriorExperience] = useState(false);
  const [experiences, setExperiences] = useState<CareerExperienceEntry[]>([
    { company: '', role: '', period: '', activities: '' },
  ]);

  // Step 4: Competências
  const [technicalSkills, setTechnicalSkills] = useState<string[]>([]);
  const [customTechSkill, setCustomTechSkill] = useState('');
  const [behavioralSkills, setBehavioralSkills] = useState<string[]>([]);
  const [customBehavioralSkill, setCustomBehavioralSkill] = useState('');
  const [toolsAndSoftware, setToolsAndSoftware] = useState('');
  const [availability, setAvailability] = useState('Imediata');
  const [motivationalSummary, setMotivationalSummary] = useState('');

  // Step 5: Documentos
  const [documents, setDocuments] = useState<CareerDocumentAttachment[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docUploadError, setDocUploadError] = useState<string | null>(null);

  // Step 6: Consentimentos separados & Anti-spam
  const [applicationConsentAccepted, setApplicationConsentAccepted] = useState(false);
  const [talentPoolConsentAccepted, setTalentPoolConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  // Submissão
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    applicationCode: string;
    status: string;
    createdAtIso: string;
    channelSource: string;
    erpSynced: boolean;
  } | null>(null);

  const cvDoc = documents.find((d) => d.kind === 'cv');
  const extraDocs = documents.filter((d) => d.kind !== 'cv');

  const toggleSkill = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    setList((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item].slice(0, 25)
    );
  };

  const handleUploadDoc = async (
    file: File | undefined,
    kind: CareerDocumentAttachment['kind']
  ) => {
    if (!file) return;
    setDocUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setDocUploadError('O ficheiro ultrapassa o limite máximo de 5 MB.');
      return;
    }
    if (kind === 'cv' && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setDocUploadError('O Curriculum Vitae principal deve estar obrigatoriamente em formato PDF.');
      return;
    }

    setUploadingDoc(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await fetch('/api/careers/upload-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'),
          kind,
          dataBase64,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        docId?: string;
        kind?: CareerDocumentAttachment['kind'];
        originalFilename?: string;
        mimeType?: string;
        size?: number;
        uploadedAtIso?: string;
      };
      if (!res.ok || !json.docId) {
        setDocUploadError(json.error || 'Falha ao enviar documento.');
        return;
      }
      const newDoc: CareerDocumentAttachment = {
        docId: json.docId,
        kind: json.kind || kind,
        originalFilename: json.originalFilename || file.name,
        mimeType: json.mimeType || file.type,
        size: json.size || file.size,
        uploadedAtIso: json.uploadedAtIso || new Date().toISOString(),
      };
      setDocuments((prev) =>
        kind === 'cv' ? [newDoc, ...prev.filter((d) => d.kind !== 'cv')] : [...prev, newDoc]
      );
    } catch {
      setDocUploadError('Erro de ligação ao enviar o ficheiro. Tente novamente.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const validateCurrentStep = (): string | null => {
    if (step === 0) {
      if (fullName.trim().length < 2) return 'Introduza o seu nome completo.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Introduza um endereço de email válido.';
      if (phone.replace(/\D/g, '').length < 6) return 'Introduza um número de telefone válido.';
      if (!interestArea.trim()) return 'Seleccione a área de interesse.';
    }
    if (step === 1) {
      if (!courseOrField.trim() || !institution.trim()) {
        return 'Indique o curso/área de formação e a instituição de ensino.';
      }
    }
    if (step === 2 && !noPriorExperience) {
      const hasValidExp = experiences.some(
        (e) => e.company.trim().length >= 2 && e.role.trim().length >= 2
      );
      if (!hasValidExp) {
        return 'Adicione pelo menos uma experiência profissional ou assinale "Sem experiência / Primeiro emprego".';
      }
    }
    if (step === 4) {
      if (!cvDoc) {
        return 'É obrigatório anexar o seu Curriculum Vitae em PDF antes de avançar.';
      }
    }
    if (step === 5) {
      if (!applicationConsentAccepted) {
        return 'Para continuar, deve autorizar o tratamento dos seus dados para esta candidatura.';
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateCurrentStep();
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCurrentStep();
    if (err) {
      setStepError(err);
      return;
    }
    if (!cvDoc || !applicationConsentAccepted) {
      setStepError('Verifique os documentos obrigatórios e o consentimento de candidatura.');
      return;
    }

    setStepError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/careers/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          applicationKind,
          jobId: targetJob?.id || '',
          jobSlug: targetJob?.slug || '',
          jobCode: targetJob?.code || '',
          jobTitle: targetJob?.title || '',
          interestArea,
          channelSource,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          whatsapp: whatsapp.trim() || phone.trim(),
          province: province.trim(),
          municipality: municipality.trim(),
          neighborhood: neighborhood.trim(),
          linkedinOrPortfolio: linkedinOrPortfolio.trim(),
          educationLevel,
          courseOrField: courseOrField.trim(),
          institution: institution.trim(),
          graduationStatus,
          graduationYear: graduationYear.trim(),
          noPriorExperience,
          experiences: noPriorExperience
            ? []
            : experiences.filter((ex) => ex.company.trim() && ex.role.trim()),
          technicalSkills,
          behavioralSkills,
          toolsAndSoftware: toolsAndSoftware.trim(),
          availability: availability.trim(),
          motivationalSummary: motivationalSummary.trim(),
          documentIds: documents.map((d) => d.docId),
          applicationConsentAccepted,
          talentPoolConsentAccepted,
          honeypot,
          formLoadedAt: formLoadedAtRef.current,
          turnstileToken,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        applicationCode?: string;
        status?: string;
        createdAtIso?: string;
        channelSource?: string;
        erpSynced?: boolean;
      };
      if (!res.ok || !json.applicationCode) {
        const msg = json.error || 'Não foi possível submeter a candidatura neste momento.';
        setStepError(msg);
        showToast({ variant: 'error', title: 'Erro na candidatura', description: msg });
        return;
      }
      setSubmittedResult({
        applicationCode: json.applicationCode,
        status: json.status || 'Candidatura recebida',
        createdAtIso: json.createdAtIso || new Date().toISOString(),
        channelSource: json.channelSource || channelSource,
        erpSynced: Boolean(json.erpSynced),
      });
      showToast({
        variant: 'success',
        title: 'Candidatura submetida!',
        description: `Código de acompanhamento: ${json.applicationCode}`,
      });
    } catch {
      const msg = 'Erro de comunicação com o servidor Ama Tec 365. Tente novamente.';
      setStepError(msg);
      showToast({ variant: 'error', title: 'Falha de comunicação', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  if (isTargetJobBlocked) {
    return (
      <>
        <SEOHead
          title="Vaga Encerrada | Ama Tec Carreiras"
          description="Esta oportunidade já não aceita candidaturas."
          path={`/carreiras/candidatura/${slug}`}
          noindex={true}
        />
        <CareersSubnav />
        <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
            <h1 className="text-2xl font-bold text-[#0B1F3A]">
              Esta vaga encontra-se encerrada para candidaturas
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Não é possível submeter candidatura para uma vaga expirada ou encerrada. Pode apresentar uma candidatura espontânea ou escolher outra oportunidade aberta.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <SmartLink
                to="/carreiras/candidatura?tipo=candidatura-espontanea"
                className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
              >
                Enviar candidatura espontânea
              </SmartLink>
              <SmartLink
                to="/carreiras/vagas"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A]"
              >
                Consultar vagas
              </SmartLink>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (submittedResult) {
    return (
      <>
        <SEOHead
          title="Candidatura Registada | Ama Tec Carreiras"
          description="A sua candidatura foi registada com sucesso no portal Ama Tec Carreiras."
          path={slug ? `/carreiras/candidatura/${slug}` : '/carreiras/candidatura'}
          noindex={Boolean(slug)}
        />
        <CareersSubnav />
        <section className="max-w-[760px] mx-auto px-4 sm:px-6 py-14">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-emerald-800">
                  Candidatura registada no sistema Ama Tec 365
                </p>
                <h1 className="text-2xl font-bold text-[#0B1F3A]">
                  Recebemos a sua candidatura com sucesso
                </h1>
              </div>
            </div>

            <div className="bg-[#F5F8FB] border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-500">Código Único de Acompanhamento</p>
                <p className="text-lg font-mono font-bold text-[#0B1F3A] tabular-nums mt-0.5">
                  {submittedResult.applicationCode}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Estado Inicial</p>
                <p className="text-sm font-bold text-[#123E68] mt-1">{submittedResult.status}</p>
              </div>
              <div>
                <p className="text-slate-500">Data e Hora de Registo</p>
                <p className="font-mono text-slate-700 tabular-nums mt-0.5">
                  {new Date(submittedResult.createdAtIso).toLocaleString('pt-AO')}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Canal de Origem</p>
                <p className="font-semibold text-slate-700 mt-0.5">{submittedResult.channelSource}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Guarde o seu código único (<strong className="font-mono">{submittedResult.applicationCode}</strong>). Poderá consultar a qualquer momento a evolução da triagem curricular ou eventuais convocatórias de entrevista em{' '}
              <strong>Acompanhar Candidatura</strong>.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <SmartLink
                to={`/carreiras/acompanhar?codigo=${encodeURIComponent(submittedResult.applicationCode)}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
              >
                <span>Acompanhar minha candidatura</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </SmartLink>
              <SmartLink
                to="/carreiras"
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Voltar ao portal Carreiras
              </SmartLink>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={
          targetJob
            ? `Candidatura: ${targetJob.title} | Ama Tec Carreiras`
            : 'Submeter Candidatura | Ama Tec Carreiras'
        }
        description="Formulário oficial de candidatura a vagas, estágios ou banco de talentos da Ama Tec integrado ao Ama Tec 365."
        path={slug ? `/carreiras/candidatura/${slug}` : '/carreiras/candidatura'}
        noindex={Boolean(slug)}
      />

      <CareersSubnav />

      <section className="bg-[#0B1F3A] text-white py-10">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 space-y-2">
          <p className="text-xs font-semibold text-[#F2B84B]">
            {targetJob
              ? `${targetJob.code} · ${OPPORTUNITY_TYPE_LABELS[targetJob.opportunityType]}`
              : 'Integração Oficial Ama Tec 365 RH'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {targetJob ? `Candidatura para ${targetJob.title}` : 'Submeter Candidatura Profissional'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Preencha as 7 etapas do processo para envio directo e seguro ao departamento de Recursos Humanos ({CAREERS_BRAND.email}).
          </p>
        </div>
      </section>

      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Indicador de Etapas */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2 tabular-nums">
            <span className="font-bold text-[#0B1F3A]">
              Etapa {step + 1} de {STEP_TITLES.length}: {STEP_TITLES[step]}
            </span>
            <span>{Math.round(((step + 1) / STEP_TITLES.length) * 100)}%</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {STEP_TITLES.map((title, idx) => (
              <button
                key={title}
                type="button"
                disabled={idx > step}
                onClick={() => {
                  if (idx <= step) {
                    setStepError(null);
                    setStep(idx);
                  }
                }}
                title={title}
                aria-label={`Etapa ${idx + 1}: ${title}`}
                className={`h-2 rounded-full transition-colors ${
                  idx <= step ? 'bg-[#0B1F3A]' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          {/* Honeypot invisível */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="career-hp">Website</label>
            <input
              id="career-hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {stepError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{stepError}</span>
            </div>
          )}

          {/* ETAPA 1: DADOS PESSOAIS */}
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B1F3A]">1. Dados Pessoais & Enquadramento</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo de Candidatura *
                  </label>
                  <select
                    value={applicationKind}
                    disabled={Boolean(targetJob)}
                    onChange={(e) => setApplicationKind(e.target.value as CareerOpportunityType)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  >
                    <option value="emprego">Emprego</option>
                    <option value="estagio-curricular">Estágio Curricular</option>
                    <option value="estagio-profissional">Estágio Profissional</option>
                    <option value="candidatura-espontanea">Candidatura Espontânea</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Área Profissional de Interesse *
                  </label>
                  <select
                    value={interestArea}
                    onChange={(e) => setInterestArea(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {CAREER_AREAS.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex.: António Manuel da Silva"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@exemplo.com"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Telefone Principal *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+244 9XX XXX XXX"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp (Opcional)
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+244 9XX XXX XXX"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Província *</label>
                  <input
                    type="text"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Município</label>
                  <input
                    type="text"
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder="Ex.: Kilamba-Kiaxi, Talatona, Luanda"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bairro</label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ex.: Golf II"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    LinkedIn ou Portfólio Online (Opcional)
                  </label>
                  <input
                    type="url"
                    value={linkedinOrPortfolio}
                    onChange={(e) => setLinkedinOrPortfolio(e.target.value)}
                    placeholder="https://www.linkedin.com/in/..."
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 2: FORMAÇÃO ACADÉMICA */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B1F3A]">2. Formação Académica</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nível Académico *
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Curso / Especialidade *
                  </label>
                  <input
                    type="text"
                    required
                    value={courseOrField}
                    onChange={(e) => setCourseOrField(e.target.value)}
                    placeholder="Ex.: Electrónica e Telecomunicações"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Instituição de Ensino / Centro *
                  </label>
                  <input
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Ex.: IMIL, IPIL, UAN, INEFOP..."
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Estado</label>
                    <select
                      value={graduationStatus}
                      onChange={(e) =>
                        setGraduationStatus(
                          e.target.value as 'concluido' | 'a-frequentar' | 'interrompido'
                        )
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="concluido">Concluído</option>
                      <option value="a-frequentar">A frequentar</option>
                      <option value="interrompido">Interrompido</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Ano</label>
                    <input
                      type="text"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="2025"
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 3: EXPERIÊNCIA PROFISSIONAL */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0B1F3A]">3. Experiência Profissional</h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noPriorExperience}
                    onChange={(e) => setNoPriorExperience(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <span>Sem experiência / Primeiro emprego</span>
                </label>
              </div>

              {noPriorExperience ? (
                <p className="text-xs text-slate-600 bg-[#F5F8FB] border border-slate-200 rounded-xl p-4">
                  Assinalado como candidato de primeiro emprego ou estágio inicial. Pode prosseguir para indicar as suas competências técnicas e formação.
                </p>
              ) : (
                <div className="space-y-4">
                  {experiences.map((exp, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-4 space-y-3 bg-[#F5F8FB]/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#123E68] tabular-nums">
                          Experiência {idx + 1}
                        </span>
                        {experiences.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExperiences((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remover</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) =>
                            setExperiences((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, company: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Empresa / Oficina"
                          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) =>
                            setExperiences((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, role: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Função exercida"
                          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="text"
                          value={exp.period}
                          onChange={(e) =>
                            setExperiences((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, period: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Período (ex.: 2022–2025)"
                          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={exp.activities}
                        onChange={(e) =>
                          setExperiences((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, activities: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Principais actividades e equipamentos trabalhados..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  ))}

                  {experiences.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExperiences((prev) => [
                          ...prev,
                          { company: '', role: '', period: '', activities: '' },
                        ])
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar outra experiência</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ETAPA 4: COMPETÊNCIAS & DISPONIBILIDADE */}
          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                4. Competências, Ferramentas & Disponibilidade
              </h2>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">Competências Técnicas</p>
                <div className="flex flex-wrap gap-2">
                  {TECHNICAL_SUGGESTIONS.map((item) => {
                    const selected = technicalSkills.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleSkill(technicalSkills, setTechnicalSkills, item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-[#F5F8FB] text-slate-700 border-slate-200 hover:border-[#123E68]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={customTechSkill}
                    onChange={(e) => setCustomTechSkill(e.target.value)}
                    placeholder="Adicionar outra competência técnica..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customTechSkill.trim();
                      if (val && !technicalSkills.includes(val)) {
                        setTechnicalSkills((prev) => [...prev, val].slice(0, 25));
                        setCustomTechSkill('');
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-[#123E68] text-white text-xs font-semibold cursor-pointer"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">Competências Comportamentais</p>
                <div className="flex flex-wrap gap-2">
                  {BEHAVIORAL_SUGGESTIONS.map((item) => {
                    const selected = behavioralSkills.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleSkill(behavioralSkills, setBehavioralSkills, item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-[#F5F8FB] text-slate-700 border-slate-200 hover:border-[#123E68]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={customBehavioralSkill}
                    onChange={(e) => setCustomBehavioralSkill(e.target.value)}
                    placeholder="Adicionar outra competência..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customBehavioralSkill.trim();
                      if (val && !behavioralSkills.includes(val)) {
                        setBehavioralSkills((prev) => [...prev, val].slice(0, 20));
                        setCustomBehavioralSkill('');
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-[#123E68] text-white text-xs font-semibold cursor-pointer"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Instrumentos / Software / Ferramentas
                  </label>
                  <input
                    type="text"
                    value={toolsAndSoftware}
                    onChange={(e) => setToolsAndSoftware(e.target.value)}
                    placeholder="Ex.: Osciloscópio, Multímetro, Estação de ar quente, Excel..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Disponibilidade de Início
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Imediata">Imediata</option>
                    <option value="Aviso prévio de 15 dias">Aviso prévio de 15 dias</option>
                    <option value="Aviso prévio de 30 dias">Aviso prévio de 30 dias</option>
                    <option value="Apenas período de estágio escolar">
                      Apenas período de estágio escolar
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resumo Motivacional (Opcional)
                </label>
                <textarea
                  rows={3}
                  value={motivationalSummary}
                  onChange={(e) => setMotivationalSummary(e.target.value)}
                  placeholder="Explique brevemente porque pretende integrar a equipa da Ama Tec..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
            </div>
          )}

          {/* ETAPA 5: DOCUMENTAÇÃO PRIVADA */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                5. Documentação Obrigatória (Cofre Privado Seguro)
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Os seus documentos são validados no servidor e armazenados num cofre privado sem acesso público. Apenas a equipa de Recursos Humanos da Ama Tec tem acesso autorizado.
              </p>

              {docUploadError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {docUploadError}
                </div>
              )}

              <div className="border border-slate-200 rounded-xl p-5 space-y-3 bg-[#F5F8FB]/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">
                      Curriculum Vitae em PDF * (Máx. 5 MB)
                    </p>
                    <p className="text-xs text-slate-500">
                      Formato estritamente PDF com assinatura binária verificada.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] cursor-pointer">
                    {uploadingDoc ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{cvDoc ? 'Substituir CV (PDF)' : 'Carregar CV (PDF)'}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      onChange={(e) => void handleUploadDoc(e.target.files?.[0], 'cv')}
                    />
                  </label>
                </div>

                {cvDoc && (
                  <div className="flex items-center justify-between gap-3 bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#0B1F3A] truncate">
                      <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="truncate">{cvDoc.originalFilename}</span>
                    </span>
                    <span className="text-slate-500 tabular-nums shrink-0">
                      {Math.round(cvDoc.size / 1024)} KB
                    </span>
                  </div>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">
                      Documentos Complementares (Opcional)
                    </p>
                    <p className="text-xs text-slate-500">
                      Declaração da escola (estágios), certificados, carta de apresentação (PDF, DOCX, JPG ou PNG).
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Anexar documento</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadDoc(
                          e.target.files?.[0],
                          applicationKind.startsWith('estagio') ? 'declaracao' : 'certificado'
                        )
                      }
                    />
                  </label>
                </div>

                {extraDocs.length > 0 && (
                  <div className="space-y-2">
                    {extraDocs.map((doc) => (
                      <div
                        key={doc.docId}
                        className="flex items-center justify-between gap-3 bg-[#F5F8FB] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-[#0B1F3A]">
                          {doc.originalFilename}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDocuments((prev) => prev.filter((d) => d.docId !== doc.docId))
                          }
                          className="text-red-700 hover:underline shrink-0 cursor-pointer"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ETAPA 6: CONSENTIMENTOS SEPARADOS & TURNSTILE */}
          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                6. Consentimento de Dados & Verificação Anti-Spam
              </h2>

              <div className="space-y-4">
                <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-[#F5F8FB]/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applicationConsentAccepted}
                    onChange={(e) => setApplicationConsentAccepted(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    <strong className="text-[#0B1F3A]">Consentimento Obrigatório de Candidatura:</strong>{' '}
                    Autorizo o tratamento dos meus dados pessoais e documentos pela {CAREERS_BRAND.location.split(',')[0] ? 'AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU)' : 'Ama Tec'} exclusivamente para análise e tramitação deste processo de recrutamento ou estágio no sistema Ama Tec 365, nos termos da{' '}
                    <SmartLink to="/politica-de-privacidade" className="underline text-[#123E68] font-semibold">
                      Política de Privacidade
                    </SmartLink>
                    .
                  </span>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={talentPoolConsentAccepted}
                    onChange={(e) => setTalentPoolConsentAccepted(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    <strong className="text-[#0B1F3A]">Banco de Talentos Ama Tec (Opcional — até 24 meses):</strong>{' '}
                    Concordo que o meu currículo seja mantido no Banco de Talentos da Ama Tec pelo período máximo de 24 meses para futuras oportunidades compatíveis com o meu perfil. Posso solicitar a eliminação a qualquer momento através de {CAREERS_BRAND.email}.
                  </span>
                </label>
              </div>

              <TurnstileWidget onToken={setTurnstileToken} />
            </div>
          )}

          {/* ETAPA 7: REVISÃO & SUBMISSÃO */}
          {step === 6 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B1F3A]">7. Revisão Final da Candidatura</h2>
              <p className="text-xs text-slate-600">
                Confirme os dados resumidos antes de submeter para o módulo de Recursos Humanos do Ama Tec 365.
              </p>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F8FB] border border-slate-200 rounded-xl p-5 text-xs">
                <div>
                  <dt className="text-slate-500">Candidato</dt>
                  <dd className="font-bold text-[#0B1F3A]">{fullName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Contactos</dt>
                  <dd className="font-medium text-slate-700">
                    {email} · {phone}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Oportunidade / Área</dt>
                  <dd className="font-bold text-[#123E68]">
                    {targetJob ? `${targetJob.title} (${targetJob.code})` : OPPORTUNITY_TYPE_LABELS[applicationKind]}{' '}
                    — {interestArea}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Formação</dt>
                  <dd className="font-medium text-slate-700">
                    {educationLevel} em {courseOrField} ({institution})
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Documentos Anexados</dt>
                  <dd className="font-medium text-slate-700">
                    {documents.map((d) => d.originalFilename).join(', ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Banco de Talentos (24 meses)</dt>
                  <dd className="font-medium text-slate-700">
                    {talentPoolConsentAccepted ? 'Autorizado (opcional)' : 'Apenas esta candidatura'}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Controlos de Navegação do Formulário */}
          <div className="pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError(null);
                  setStep((s) => Math.max(0, s - 1));
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>
            ) : (
              <SmartLink
                to="/carreiras/vagas"
                className="text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
              >
                Cancelar
              </SmartLink>
            )}

            {step < STEP_TITLES.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] cursor-pointer"
              >
                <span>Seguinte</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <ActionSaveButton
                status={submitting ? 'saving' : stepError ? 'error' : 'idle'}
                idleLabel="Submeter Candidatura"
                savingLabel="A registar no Ama Tec 365..."
                errorLabel="Tentar submeter novamente"
                className="px-6 py-3 text-xs"
              />
            )}
          </div>
        </form>
      </section>
    </>
  );
}
