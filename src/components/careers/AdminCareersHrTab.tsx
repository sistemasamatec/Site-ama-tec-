import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ActionSaveButton,
  InlineActionBanner,
  useActionFeedbackRegistry,
} from '../ActionFeedback';
import { useToast } from '../../context/ToastContext';
import { formatAdminErrorMessage } from '../../lib/adminFeedback';
import {
  CANDIDATE_STATUS_ORDER,
  CAREER_AREAS,
  EDUCATION_LEVEL_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  isJobPubliclyActive,
  OPPORTUNITY_TYPE_LABELS,
} from '../../data/careers';
import {
  deleteJobPostingAdmin,
  recordJobAuditLogAdmin,
  saveJobPostingAdmin,
  toggleJobPostingPublishAdmin,
  updateJobPostingAdmin,
} from '../../lib/erpService';
import type {
  CandidateApplicationStatus,
  CareerApplicationRecord,
  CareerJobStatus,
  CareerOpportunityType,
  CareerWorkSchedule,
  JobPostingRecord,
} from '../../types/erp';

interface AdminCareersHrTabProps {
  user: User;
  jobPostings: JobPostingRecord[];
  onFeedback: (msg: string, variant?: 'success' | 'error') => void;
}

type AdminAppItem = CareerApplicationRecord & {
  signedDocuments?: Array<{
    docId: string;
    kind: string;
    originalFilename: string;
    mimeType: string;
    size: number;
    downloadUrl: string;
  }>;
};

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitCommas(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function slugifyTitle(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AdminCareersHrTab({
  user,
  jobPostings,
  onFeedback,
}: AdminCareersHrTabProps) {
  // Formulário de vaga
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [slug, setSlug] = useState('');
  const [department, setDepartment] = useState<string>(CAREER_AREAS[0]?.name || 'Técnicos de Electrónica');
  const [opportunityType, setOpportunityType] = useState<CareerOpportunityType>('emprego');
  const [workSchedule, setWorkSchedule] = useState<CareerWorkSchedule>('tempo-integral');
  const [location, setLocation] = useState('Luanda (Golf II, Kilamba-Kiaxi)');
  const [educationLevel, setEducationLevel] = useState<string>(EDUCATION_LEVEL_OPTIONS[0]);
  const [experienceLevel, setExperienceLevel] = useState<string>(EXPERIENCE_LEVEL_OPTIONS[2]);
  const [headcount, setHeadcount] = useState(1);
  const [closingDate, setClosingDate] = useState('2027-01-31');
  const [remunerationNote, setRemunerationNote] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [techSkillsText, setTechSkillsText] = useState('');
  const [behavSkillsText, setBehavSkillsText] = useState('');
  const [requiredDocsText, setRequiredDocsText] = useState('Curriculum Vitae em PDF\nCópia do BI');
  const [shareHashtags, setShareHashtags] = useState('#AmaTec #AmaTecCarreiras #EmpregoAngola #Luanda');
  const [status, setStatus] = useState<CareerJobStatus>('aberta');
  const [published, setPublished] = useState(true);
  const [savingJob, setSavingJob] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const { showToast } = useToast();
  const {
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  } = useActionFeedbackRegistry();

  // Lista de candidaturas recebidas no servidor
  const [applications, setApplications] = useState<AdminAppItem[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [appSearch, setAppSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<AdminAppItem | null>(null);
  const [editAppStatus, setEditAppStatus] = useState<CandidateApplicationStatus>('Candidatura recebida');
  const [editNextStep, setEditNextStep] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [updatingApp, setUpdatingApp] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoadingApps(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/careers/admin/applications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Falha ao carregar lista de candidaturas.');
      }
      const json = (await res.json()) as { applications?: AdminAppItem[] };
      setApplications(json.applications || []);
    } catch (err) {
      const msg = formatAdminErrorMessage(err, 'Não foi possível actualizar a lista de candidaturas.');
      showToast({ variant: 'error', title: 'Erro ao carregar candidaturas', description: msg });
    } finally {
      setLoadingApps(false);
    }
  }, [showToast, user]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const resetJobForm = () => {
    setEditingId(null);
    setTitle('');
    setCode('');
    setSlug('');
    setDepartment(CAREER_AREAS[0]?.name || 'Técnicos de Electrónica');
    setOpportunityType('emprego');
    setWorkSchedule('tempo-integral');
    setLocation('Luanda (Golf II, Kilamba-Kiaxi)');
    setEducationLevel(EDUCATION_LEVEL_OPTIONS[0]);
    setExperienceLevel(EXPERIENCE_LEVEL_OPTIONS[2]);
    setHeadcount(1);
    setClosingDate('2027-01-31');
    setRemunerationNote('');
    setDescription('');
    setResponsibilitiesText('');
    setRequirementsText('');
    setTechSkillsText('');
    setBehavSkillsText('');
    setRequiredDocsText('Curriculum Vitae em PDF\nCópia do BI');
    setShareHashtags('#AmaTec #AmaTecCarreiras #EmpregoAngola #Luanda');
    setStatus('aberta');
    setPublished(true);
  };

  const loadJobIntoForm = (job: JobPostingRecord) => {
    setEditingId(job.id || null);
    setTitle(job.title);
    setCode(job.code);
    setSlug(job.slug);
    setDepartment(job.department);
    setOpportunityType(job.opportunityType);
    setWorkSchedule(job.workSchedule);
    setLocation(job.location);
    setEducationLevel(job.educationLevel);
    setExperienceLevel(job.experienceLevel);
    setHeadcount(job.headcount || 1);
    setClosingDate(job.closingDate || '');
    setRemunerationNote(job.remunerationNote || '');
    setDescription(job.description || '');
    setResponsibilitiesText((job.responsibilities || []).join('\n'));
    setRequirementsText((job.requirements || []).join('\n'));
    setTechSkillsText((job.technicalSkills || []).join(', '));
    setBehavSkillsText((job.behavioralSkills || []).join(', '));
    setRequiredDocsText((job.requiredDocuments || []).join('\n'));
    setShareHashtags(job.shareHashtags || '#AmaTec #AmaTecCarreiras #EmpregoAngola #Luanda');
    setStatus(job.status);
    setPublished(job.published);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const responsibilities = splitLines(responsibilitiesText);
    const requirements = splitLines(requirementsText);

    if (trimmedTitle.length < 3) {
      const msg = 'O título da vaga deve ter pelo menos 3 caracteres.';
      markError('job-save', msg);
      onFeedback(msg, 'error');
      return;
    }
    if (trimmedDesc.length < 10) {
      const msg = 'A descrição da oportunidade deve ter pelo menos 10 caracteres.';
      markError('job-save', msg);
      onFeedback(msg, 'error');
      return;
    }
    if (responsibilities.length === 0) {
      const msg = 'Indique pelo menos 1 responsabilidade (uma por linha).';
      markError('job-save', msg);
      onFeedback(msg, 'error');
      return;
    }
    if (requirements.length === 0) {
      const msg = 'Indique pelo menos 1 requisito da vaga (um por linha).';
      markError('job-save', msg);
      onFeedback(msg, 'error');
      return;
    }

    setSavingJob(true);
    startAction('job-save');
    try {
      const cleanSlug = slugifyTitle(slug || trimmedTitle) || `vaga-${Date.now()}`;
      const cleanCode = code.trim() || `VAGA-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      const payload: Omit<JobPostingRecord, 'createdAt' | 'updatedAt'> = {
        ...(editingId ? { id: editingId } : {}),
        slug: cleanSlug,
        code: cleanCode,
        title: trimmedTitle,
        department,
        opportunityType,
        workSchedule,
        location: location.trim() || 'Luanda (Golf II, Kilamba-Kiaxi)',
        educationLevel,
        experienceLevel,
        description: trimmedDesc,
        responsibilities,
        requirements,
        technicalSkills: splitCommas(techSkillsText),
        behavioralSkills: splitCommas(behavSkillsText),
        requiredDocuments: splitLines(requiredDocsText),
        headcount: Math.max(1, Number(headcount) || 1),
        remunerationNote: remunerationNote.trim(),
        closingDate: closingDate.trim() || '2027-01-31',
        publishedAt: new Date().toISOString().slice(0, 10),
        shareHashtags: shareHashtags.trim(),
        status,
        published,
      };

      let savedId = editingId || '';
      if (editingId) {
        await updateJobPostingAdmin(editingId, payload);
        await recordJobAuditLogAdmin(
          user.uid,
          user.email || undefined,
          editingId,
          'UPDATE_JOB_POSTING',
          `Vaga actualizada: ${payload.title} (${payload.code})`
        );
        const msg = `Vaga "${payload.title}" actualizada com sucesso.`;
        markSuccess('job-save', msg);
        onFeedback(msg, 'success');
      } else {
        savedId = await saveJobPostingAdmin(payload);
        await recordJobAuditLogAdmin(
          user.uid,
          user.email || undefined,
          savedId,
          'CREATE_JOB_POSTING',
          `Vaga criada: ${payload.title} (${payload.code})`
        );
        const msg = `Vaga "${payload.title}" gravada e publicada no portal de Carreiras.`;
        markSuccess('job-save', msg);
        onFeedback(msg, 'success');
      }

      const token = await user.getIdToken();
      void fetch('/api/careers/admin/sync-job', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...payload, id: savedId }),
      }).catch(() => undefined);

      resetJobForm();
    } catch (err) {
      const msg = formatAdminErrorMessage(err, 'Não foi possível guardar a vaga no Firestore.');
      markError('job-save', msg);
      onFeedback(msg, 'error');
    } finally {
      setSavingJob(false);
    }
  };

  const handleToggleJobPublish = async (job: JobPostingRecord) => {
    if (!job.id) return;
    const nextPublished = !job.published;
    try {
      await toggleJobPostingPublishAdmin(job.id, nextPublished);
      const msg = nextPublished
        ? `Vaga "${job.title}" publicada no portal de Carreiras.`
        : `Vaga "${job.title}" ocultada do portal de Carreiras.`;
      markSuccess('job-list', msg);
      onFeedback(msg, 'success');
    } catch (err) {
      const msg = formatAdminErrorMessage(err, 'Não foi possível alterar a visibilidade da vaga.');
      markError('job-list', msg);
      onFeedback(msg, 'error');
    }
  };

  const handleDeleteJob = async (job: JobPostingRecord) => {
    if (!job.id) return;
    try {
      await deleteJobPostingAdmin(job.id);
      const msg = `Vaga "${job.title}" eliminada.`;
      markSuccess('job-list', msg);
      onFeedback(msg, 'success');
    } catch (err) {
      const msg = formatAdminErrorMessage(err, 'Não foi possível eliminar a vaga.');
      markError('job-list', msg);
      onFeedback(msg, 'error');
    }
  };

  const handleDownloadPrivateDoc = async (docId: string, filename: string) => {
    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/careers/documents/${encodeURIComponent(docId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Documento não encontrado ou sem autorização.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast({ variant: 'success', title: 'Documento transferido', description: filename });
    } catch (err) {
      const msg = formatAdminErrorMessage(err, 'Não foi possível transferir o documento do cofre privado.');
      markError('app-update', msg);
      onFeedback(msg, 'error');
    }
  };

  const handleUpdateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    setUpdatingApp(true);
    startAction('app-update');
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `/api/careers/admin/applications/${encodeURIComponent(selectedApp.applicationCode)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: editAppStatus,
            nextStepNote: editNextStep.trim(),
            candidateMessage: editMessage.trim() || undefined,
          }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        application?: AdminAppItem;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Falha ao actualizar estado da candidatura.');
      }
      if (json.application) {
        setApplications((prev) =>
          prev.map((a) =>
            a.applicationCode === json.application!.applicationCode
              ? { ...a, ...json.application! }
              : a
          )
        );
        setSelectedApp((prev) => (prev ? { ...prev, ...json.application! } : prev));
      }
      setEditMessage('');
      const msg = `Estado da candidatura ${selectedApp.applicationCode} actualizado para "${editAppStatus}".`;
      markSuccess('app-update', msg);
      onFeedback(msg, 'success');
    } catch (err) {
      const msg = formatAdminErrorMessage(err, 'Erro ao actualizar o estado da candidatura.');
      markError('app-update', msg);
      onFeedback(msg, 'error');
    } finally {
      setUpdatingApp(false);
    }
  };

  const filteredApps = applications.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    if (appSearch.trim()) {
      const q = appSearch.trim().toLowerCase();
      const hay = `${a.applicationCode} ${a.fullName} ${a.email} ${a.interestArea} ${a.jobTitle || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* 1. Gestão de Vagas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSaveJob}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#123E68]" />
              <span>{editingId ? 'Editar Vaga / Oportunidade' : 'Publicar Nova Vaga / Estágio'}</span>
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetJobForm}
                className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
              >
                Cancelar edição
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Título da Vaga *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Técnico de Electrónica Sénior"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Código Interno
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VAGA-2026-01"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Slug URL</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="tecnico-eletronica-luanda"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Área *</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {CAREER_AREAS.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Modalidade</label>
              <select
                value={opportunityType}
                onChange={(e) => setOpportunityType(e.target.value as CareerOpportunityType)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="emprego">Emprego</option>
                <option value="estagio-curricular">Estágio Curricular</option>
                <option value="estagio-profissional">Estágio Profissional</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Regime</label>
              <select
                value={workSchedule}
                onChange={(e) => setWorkSchedule(e.target.value as CareerWorkSchedule)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="tempo-integral">Tempo Integral</option>
                <option value="tempo-parcial">Tempo Parcial</option>
                <option value="flexivel">Flexível</option>
                <option value="estagio">Regime Estágio</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Local</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Vagas</label>
              <input
                type="number"
                min={1}
                max={100}
                value={headcount}
                onChange={(e) => setHeadcount(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Prazo</label>
              <input
                type="date"
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Escolaridade</label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {EDUCATION_LEVEL_OPTIONS.map((edu) => (
                  <option key={edu} value={edu}>
                    {edu}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Experiência</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {EXPERIENCE_LEVEL_OPTIONS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Descrição da Oportunidade *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição clara das funções e objectivos do posto..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Responsabilidades (1 por linha) *
              </label>
              <textarea
                required
                rows={3}
                value={responsibilitiesText}
                onChange={(e) => setResponsibilitiesText(e.target.value)}
                placeholder="Diagnosticar e reparar equipamentos electrónicos"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Requisitos (1 por linha) *
              </label>
              <textarea
                required
                rows={3}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                placeholder="Curso técnico de Electrónica ou equivalente"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Competências Técnicas (vírgulas)
              </label>
              <input
                type="text"
                value={techSkillsText}
                onChange={(e) => setTechSkillsText(e.target.value)}
                placeholder="Soldadura SMD, Diagnóstico Inverter"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Hashtags para Redes Sociais
              </label>
              <input
                type="text"
                value={shareHashtags}
                onChange={(e) => setShareHashtags(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <InlineActionBanner
            status={inlineMap['job-save']}
            onDismiss={() => clearInline('job-save')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CareerJobStatus)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="aberta">Aberta</option>
                <option value="rascunho">Rascunho</option>
                <option value="pausada">Pausada</option>
                <option value="encerrada">Encerrada</option>
              </select>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Visível no Portal Público</span>
            </label>
            <div className="pt-4 flex justify-end">
              <ActionSaveButton
                status={savingJob ? 'saving' : getButtonStatus('job-save')}
                idleLabel={editingId ? 'Guardar alterações' : 'Publicar oportunidade'}
                savingLabel="A guardar..."
                successLabel="Guardado!"
                className="px-4 py-2.5 text-xs"
              />
            </div>
          </div>
        </form>

        {/* Lista de Vagas Publicadas / Rascunhos */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Vagas e Oportunidades ({jobPostings.length})
          </h3>
          <InlineActionBanner
            status={inlineMap['job-list']}
            onDismiss={() => clearInline('job-list')}
          />
          {jobPostings.length === 0 ? (
            <p className="text-xs text-slate-500">
              Nenhuma vaga registada ainda. O portal público exibe apenas vagas aqui criadas e activas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto space-y-2">
              {jobPostings.map((job) => {
                const active = isJobPubliclyActive(job);
                return (
                  <div key={job.id || job.slug} className="pt-3 first:pt-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {job.code} · {OPPORTUNITY_TYPE_LABELS[job.opportunityType]} ·{' '}
                          {active ? 'Activa no site' : `${job.status} / oculta`}
                        </p>
                        <p className="text-sm font-bold text-[#0B1F3A]">{job.title}</p>
                        <p className="text-xs text-slate-500">
                          {job.department} · até {job.closingDate || 'contínuo'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Copiar link de partilha"
                          onClick={() => {
                            void navigator.clipboard.writeText(
                              `https://amatec.ao/carreiras/vaga/${job.slug}`
                            );
                            setCopiedSlug(job.slug);
                            window.setTimeout(() => setCopiedSlug(null), 1800);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {copiedSlug === job.slug ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Editar vaga"
                          onClick={() => loadJobIntoForm(job)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title={job.published ? 'Ocultar do portal' : 'Publicar no portal'}
                          onClick={() => void handleToggleJobPublish(job)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {job.published ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Eliminar vaga"
                          onClick={() => void handleDeleteJob(job)}
                          className="p-1.5 rounded-lg border border-slate-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 2. Candidaturas Recebidas & Integração Ama Tec 365 RH */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Candidaturas Recebidas ({applications.length})
            </h2>
            <p className="text-xs text-slate-500">
              Currículos em PDF armazenados no cofre privado, estado sincronizado com o módulo RH do Ama Tec 365.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadApplications()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingApps ? 'animate-spin' : ''}`} />
            <span>Actualizar lista</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="search"
            value={appSearch}
            onChange={(e) => setAppSearch(e.target.value)}
            placeholder="Pesquisar por código AT-CAND, nome, email ou área..."
            className="px-3 py-2 text-xs rounded-lg border border-slate-300"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="">Todos os estados do processo selectivo</option>
            {CANDIDATE_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 divide-y divide-slate-100 max-h-[520px] overflow-y-auto border border-slate-200 rounded-xl p-4">
            {filteredApps.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Nenhuma candidatura corresponde aos critérios actuais.
              </p>
            ) : (
              filteredApps.map((appItem) => (
                <div
                  key={appItem.applicationCode}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-mono text-[#123E68] font-semibold tabular-nums">
                      {appItem.applicationCode} · {appItem.status}
                    </p>
                    <p className="text-sm font-bold text-[#0B1F3A] truncate">{appItem.fullName}</p>
                    <p className="text-xs text-slate-600 truncate">
                      {appItem.jobTitle || OPPORTUNITY_TYPE_LABELS[appItem.applicationKind]} ·{' '}
                      {appItem.interestArea}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {appItem.email} · {appItem.phone} · Canal: {appItem.channelSource}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedApp(appItem);
                      setEditAppStatus(appItem.status);
                      setEditNextStep(appItem.nextStepNote || '');
                      setEditMessage('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] shrink-0 cursor-pointer"
                  >
                    Gerir
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5 border border-slate-200 rounded-xl p-5 bg-[#F5F8FB]/60">
            {selectedApp ? (
              <form onSubmit={handleUpdateApplication} className="space-y-4">
                <div>
                  <p className="text-xs font-mono font-bold text-[#123E68] tabular-nums">
                    {selectedApp.applicationCode}
                  </p>
                  <h3 className="text-base font-bold text-[#0B1F3A]">{selectedApp.fullName}</h3>
                  <p className="text-xs text-slate-600">
                    {selectedApp.educationLevel} · {selectedApp.courseOrField} (
                    {selectedApp.institution})
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Banco de Talentos (24 meses):{' '}
                    {selectedApp.talentPoolConsentAccepted ? 'Sim' : 'Não'} · Sincronizado ERP:{' '}
                    {selectedApp.syncedToErp ? 'Sim' : 'Local / Pendente'}
                  </p>
                </div>

                {selectedApp.documents && selectedApp.documents.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    <p className="text-xs font-bold text-[#0B1F3A]">Documentos Privados</p>
                    {selectedApp.documents.map((doc) => (
                      <button
                        key={doc.docId}
                        type="button"
                        onClick={() =>
                          void handleDownloadPrivateDoc(doc.docId, doc.originalFilename)
                        }
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                      >
                        <span className="truncate">
                          [{doc.kind.toUpperCase()}] {doc.originalFilename}
                        </span>
                        <Download className="w-3.5 h-3.5 text-[#123E68] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Alterar Estado do Processo
                    </label>
                    <select
                      value={editAppStatus}
                      onChange={(e) =>
                        setEditAppStatus(e.target.value as CandidateApplicationStatus)
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      {CANDIDATE_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Nota Pública de Próximo Passo (visível ao candidato)
                    </label>
                    <input
                      type="text"
                      value={editNextStep}
                      onChange={(e) => setEditNextStep(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Mensagem Oficial ao Candidato (opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={editMessage}
                      onChange={(e) => setEditMessage(e.target.value)}
                      placeholder="Ex.: Convocatória para entrevista técnica na sede Golf II..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>

                  <InlineActionBanner
                    status={inlineMap['app-update']}
                    onDismiss={() => clearInline('app-update')}
                  />

                  <ActionSaveButton
                    status={updatingApp ? 'saving' : getButtonStatus('app-update')}
                    idleLabel="Actualizar estado da candidatura"
                    savingLabel="A guardar..."
                    successLabel="Estado actualizado!"
                    className="w-full px-4 py-2.5 text-xs"
                  />
                </div>
              </form>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">
                Seleccione uma candidatura ao lado para transferir o CV em PDF ou actualizar a etapa selectiva.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
