import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ImagePickerField, type GalleryImageOption } from './ImagePickerField';
import {
  ActionSaveButton,
  InlineActionBanner,
  useActionFeedbackRegistry,
} from './ActionFeedback';
import { SERVICES_CATALOG } from '../data/services';
import { VIDEO_CATEGORIES } from '../data/defaultContent';
import {
  defaultServiceToRecord,
  deleteServiceItemAdmin,
  normalizeServiceSlug,
  recordServiceAuditLogAdmin,
  saveServiceItemAdmin,
  seedDefaultServicesToFirestoreAdmin,
  toggleServicePublishAdmin,
  updateServiceItemAdmin,
} from '../lib/erpService';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import { useAppContext } from '../context/AppContext';
import type { ServiceFaqItem, ServiceItemRecord } from '../types/erp';

interface AdminServicesCrudTabProps {
  user: User;
  dbServices: ServiceItemRecord[];
  servicesManaged: boolean;
  galleryOptions: GalleryImageOption[];
  onUploaded: () => void;
  onFeedback: (message: string, variant?: 'success' | 'error') => void;
}

interface ServiceFormState {
  id: string | null;
  slug: string;
  number: string;
  title: string;
  shortTitle: string;
  intro: string;
  description: string;
  defaultBannerImageUrl: string;
  defaultVideoCategories: string[];
  matchKeywordsText: string;
  coveredEquipmentsText: string;
  relatedEquipmentSlugsText: string;
  evaluatedProblemsText: string;
  processStepsText: string;
  benefitsText: string;
  faqs: ServiceFaqItem[];
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  slugTouched: boolean;
}

function linesToArray(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function commasToArray(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function nextServiceNumber(list: ServiceItemRecord[]): string {
  const nums = list
    .map((s) => Number.parseInt(s.number, 10))
    .filter((n) => Number.isFinite(n));
  const max = nums.length > 0 ? Math.max(...nums) : 0;
  return String(max + 1).padStart(2, '0');
}

function buildEmptyForm(list: ServiceItemRecord[]): ServiceFormState {
  return {
    id: null,
    slug: '',
    number: nextServiceNumber(list),
    title: '',
    shortTitle: '',
    intro: '',
    description: '',
    defaultBannerImageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    defaultVideoCategories: [VIDEO_CATEGORIES[0]],
    matchKeywordsText: '',
    coveredEquipmentsText: '',
    relatedEquipmentSlugsText: '',
    evaluatedProblemsText: '',
    processStepsText: '',
    benefitsText: '',
    faqs: [],
    seoTitle: '',
    seoDescription: '',
    published: true,
    slugTouched: false,
  };
}

function serviceToForm(svc: ServiceItemRecord): ServiceFormState {
  return {
    id: svc.id || svc.slug,
    slug: svc.slug,
    number: svc.number || '01',
    title: svc.title || '',
    shortTitle: svc.shortTitle || '',
    intro: svc.intro || '',
    description: svc.description || '',
    defaultBannerImageUrl:
      svc.defaultBannerImageUrl || '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    defaultVideoCategories: Array.isArray(svc.defaultVideoCategories)
      ? [...svc.defaultVideoCategories]
      : [],
    matchKeywordsText: (svc.matchKeywords || []).join(', '),
    coveredEquipmentsText: (svc.coveredEquipments || []).join('\n'),
    relatedEquipmentSlugsText: (svc.relatedEquipmentSlugs || []).join(', '),
    evaluatedProblemsText: (svc.evaluatedProblems || []).join('\n'),
    processStepsText: (svc.processSteps || []).join('\n'),
    benefitsText: (svc.benefits || []).join('\n'),
    faqs: Array.isArray(svc.faqs) ? svc.faqs.map((f) => ({ ...f })) : [],
    seoTitle: svc.seoTitle || '',
    seoDescription: svc.seoDescription || '',
    published: svc.published !== false,
    slugTouched: true,
  };
}

export function AdminServicesCrudTab({
  user,
  dbServices,
  servicesManaged,
  galleryOptions,
  onUploaded,
  onFeedback,
}: AdminServicesCrudTabProps) {
  const { equipments } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ServiceFormState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmSeedOpen, setConfirmSeedOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  } = useActionFeedbackRegistry();

  // Mostra os serviços do Firestore se já estiver gerido; caso contrário exibe os 10 padrão prontos para CRUD.
  const effectiveServices = useMemo<ServiceItemRecord[]>(() => {
    if (servicesManaged) {
      return dbServices;
    }
    return SERVICES_CATALOG.map((s) => defaultServiceToRecord(s));
  }, [dbServices, servicesManaged]);

  const counts = useMemo(() => {
    const published = effectiveServices.filter((s) => s.published !== false).length;
    return {
      total: effectiveServices.length,
      published,
      draft: effectiveServices.length - published,
    };
  }, [effectiveServices]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveServices.filter((svc) => {
      if (statusFilter === 'published' && svc.published === false) return false;
      if (statusFilter === 'draft' && svc.published !== false) return false;
      if (!q) return true;
      return (
        svc.title.toLowerCase().includes(q) ||
        svc.shortTitle.toLowerCase().includes(q) ||
        svc.slug.toLowerCase().includes(q) ||
        svc.intro.toLowerCase().includes(q) ||
        svc.number.toLowerCase().includes(q)
      );
    });
  }, [effectiveServices, searchQuery, statusFilter]);

  const openCreateForm = () => {
    clearInline('svc-save');
    setForm(buildEmptyForm(effectiveServices));
    setFormOpen(true);
    setConfirmDeleteId(null);
  };

  const openEditForm = (svc: ServiceItemRecord) => {
    clearInline('svc-save');
    setForm(serviceToForm(svc));
    setFormOpen(true);
    setConfirmDeleteId(null);
  };

  const closeForm = () => {
    setFormOpen(false);
    setForm(null);
    clearInline('svc-save');
  };

  const handleToggleVideoCat = (cat: string) => {
    if (!form) return;
    const exists = form.defaultVideoCategories.includes(cat);
    setForm({
      ...form,
      defaultVideoCategories: exists
        ? form.defaultVideoCategories.filter((c) => c !== cat)
        : [...form.defaultVideoCategories, cat],
    });
  };

  const handleAddFaq = () => {
    if (!form) return;
    setForm({
      ...form,
      faqs: [...form.faqs, { question: '', answer: '' }],
    });
  };

  const handleUpdateFaq = (idx: number, field: 'question' | 'answer', value: string) => {
    if (!form) return;
    const next = form.faqs.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    setForm({ ...form, faqs: next });
  };

  const handleRemoveFaq = (idx: number) => {
    if (!form) return;
    setForm({ ...form, faqs: form.faqs.filter((_, i) => i !== idx) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const title = form.title.trim();
    const shortTitle = (form.shortTitle || form.title).trim();
    const intro = form.intro.trim();
    const description = form.description.trim();
    const slug = normalizeServiceSlug(form.slug || title);

    if (title.length < 2) {
      markError('svc-save', 'O título do serviço deve ter pelo menos 2 caracteres.');
      return;
    }
    if (!slug || slug.length < 2) {
      markError('svc-save', 'Defina um slug válido (letras, números e hífenes).');
      return;
    }
    if (intro.length < 5) {
      markError('svc-save', 'A introdução curta deve ter pelo menos 5 caracteres.');
      return;
    }
    if (description.length < 10) {
      markError('svc-save', 'A descrição completa deve ter pelo menos 10 caracteres.');
      return;
    }

    const isEditing = Boolean(form.id);
    if (!isEditing && effectiveServices.some((s) => s.slug === slug)) {
      markError('svc-save', `Já existe um serviço com o slug "/servicos/${slug}". Escolha outro.`);
      return;
    }

    startAction('svc-save');
    try {
      // Se ainda não existem serviços guardados no Firestore, materializa os 10 padrão
      // antes de criar/editar para nunca perder os serviços originais do site.
      if (!servicesManaged && dbServices.length === 0) {
        await seedDefaultServicesToFirestoreAdmin();
      }

      const payload: Omit<ServiceItemRecord, 'id' | 'isDefaultSource' | 'createdAt' | 'updatedAt'> = {
        slug,
        number: form.number.trim() || nextServiceNumber(effectiveServices),
        title,
        shortTitle,
        intro,
        description,
        defaultBannerImageUrl:
          form.defaultBannerImageUrl.trim() ||
          '/src/assets/images/cat_home_appliances_1796190587702.jpg',
        defaultVideoCategories: form.defaultVideoCategories,
        matchKeywords: commasToArray(form.matchKeywordsText),
        coveredEquipments: linesToArray(form.coveredEquipmentsText),
        relatedEquipmentSlugs: commasToArray(form.relatedEquipmentSlugsText),
        evaluatedProblems: linesToArray(form.evaluatedProblemsText),
        processSteps: linesToArray(form.processStepsText),
        benefits: linesToArray(form.benefitsText),
        faqs: form.faqs
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
          .filter((f) => f.question && f.answer),
        seoTitle: form.seoTitle.trim() || `${title} | Ama Tec`,
        seoDescription: form.seoDescription.trim() || intro,
        published: form.published,
      };

      if (isEditing && form.id) {
        const existsInDb = dbServices.some((s) => s.id === form.id);
        if (existsInDb) {
          await updateServiceItemAdmin(form.id, payload);
        } else {
          await saveServiceItemAdmin({ ...payload, id: form.id });
        }
        await recordServiceAuditLogAdmin(
          user.uid,
          user.email || undefined,
          form.id,
          'update',
          `Serviço "${title}" actualizado.`
        );
        const msg = `Serviço "${title}" actualizado com sucesso.`;
        markSuccess('svc-save', msg);
        onFeedback(msg, 'success');
      } else {
        const newId = await saveServiceItemAdmin(payload);
        await recordServiceAuditLogAdmin(
          user.uid,
          user.email || undefined,
          newId,
          'create',
          `Novo serviço "${title}" adicionado (/servicos/${slug}).`
        );
        const msg = `Serviço "${title}" adicionado e disponível em /servicos/${slug}.`;
        markSuccess('svc-save', msg);
        onFeedback(msg, 'success');
      }

      setFormOpen(false);
      setForm(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao guardar serviço.';
      markError('svc-save', msg);
      onFeedback(msg, 'error');
    }
  };

  const handleTogglePublish = async (svc: ServiceItemRecord) => {
    const id = svc.id || svc.slug;
    const nextPublished = svc.published === false;
    setBusyId(id);
    try {
      if (!servicesManaged && dbServices.length === 0) {
        await seedDefaultServicesToFirestoreAdmin();
      }
      await toggleServicePublishAdmin(id, nextPublished);
      await recordServiceAuditLogAdmin(
        user.uid,
        user.email || undefined,
        id,
        nextPublished ? 'publish' : 'unpublish',
        `Serviço "${svc.title}" ${nextPublished ? 'publicado' : 'ocultado (rascunho)'}.`
      );
      onFeedback(
        nextPublished
          ? `Serviço "${svc.title}" publicado no site.`
          : `Serviço "${svc.title}" movido para rascunho (oculto do público).`,
        'success'
      );
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao alterar estado do serviço.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (svc: ServiceItemRecord) => {
    const id = svc.id || svc.slug;
    setBusyId(id);
    try {
      if (!servicesManaged && dbServices.length === 0) {
        // Materializa apenas os restantes serviços padrão para que o apagado deixe de existir em todo o site.
        await seedDefaultServicesToFirestoreAdmin(svc.slug);
      } else {
        await deleteServiceItemAdmin(id);
      }
      await recordServiceAuditLogAdmin(
        user.uid,
        user.email || undefined,
        id,
        'delete',
        `Serviço "${svc.title}" (/servicos/${svc.slug}) apagado.`
      );
      setConfirmDeleteId(null);
      if (form?.id === id) {
        closeForm();
      }
      onFeedback(`Serviço "${svc.title}" apagado com sucesso.`, 'success');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao apagar serviço.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreDefaults = async () => {
    startAction('svc-seed');
    try {
      const count = await seedDefaultServicesToFirestoreAdmin();
      await recordServiceAuditLogAdmin(
        user.uid,
        user.email || undefined,
        'defaults',
        'sync_defaults',
        `${count} serviços padrão sincronizados na base de dados.`
      );
      setConfirmSeedOpen(false);
      const msg = `${count} serviços padrão sincronizados com a base de dados.`;
      markSuccess('svc-seed', msg);
      onFeedback(msg, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao sincronizar serviços padrão.';
      markError('svc-seed', msg);
      onFeedback(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho e KPIs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Gestão de Serviços (CRUD Completo)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Adicione novos serviços, edite textos e banners, oculte temporariamente ou apague serviços. As alterações actualizam o site público, o menu e o agendamento.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {confirmSeedOpen ? (
              <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs">
                <span className="text-amber-900 font-medium">
                  Repor os 10 serviços padrão na BD?
                </span>
                <ActionSaveButton
                  type="button"
                  status={getButtonStatus('svc-seed')}
                  onClick={() => void handleRestoreDefaults()}
                  idleLabel="Confirmar"
                  savingLabel="A repor..."
                  successLabel="Repostos!"
                  className="px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setConfirmSeedOpen(false)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSeedOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{servicesManaged ? 'Repor 10 padrão' : 'Sincronizar 10 padrão'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar serviço</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3.5 rounded-xl bg-[#F5F8FB] border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500">Total</p>
            <p className="text-xl font-bold text-[#0B1F3A] tabular-nums mt-0.5">{counts.total}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F8FB] border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500">Publicados</p>
            <p className="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">{counts.published}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F8FB] border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500">Rascunhos</p>
            <p className="text-xl font-bold text-slate-700 tabular-nums mt-0.5">{counts.draft}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F8FB] border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500">Fonte actual</p>
            <p className="text-xs font-bold text-[#123E68] mt-1.5">
              {servicesManaged ? 'Base de dados (Firestore)' : 'Padrão (10 serviços)'}
            </p>
          </div>
        </div>

        <InlineActionBanner
          status={inlineMap['svc-seed']}
          onDismiss={() => clearInline('svc-seed')}
        />
      </div>

      {/* Formulário Criar / Editar Serviço */}
      {formOpen && form && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#0B1F3A]">
                {form.id ? `Editar serviço: ${form.title || form.slug}` : 'Novo serviço'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Endereço público: <span className="font-mono text-[#123E68]">/servicos/{normalizeServiceSlug(form.slug || form.title) || 'novo-servico'}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Fechar formulário"
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ordem / Nº
              </label>
              <input
                type="text"
                maxLength={8}
                required
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
                placeholder="11"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono"
              />
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título completo *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={form.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setForm({
                    ...form,
                    title: nextTitle,
                    slug: form.slugTouched ? form.slug : normalizeServiceSlug(nextTitle),
                  });
                }}
                placeholder="Ex: Reparação de Ar Condicionado"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título curto *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.shortTitle}
                onChange={(e) => setForm({ ...form, shortTitle: e.target.value })}
                placeholder="Ex: Ar Condicionado"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-8">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Slug / Identificador de URL *
              </label>
              <input
                type="text"
                required
                maxLength={128}
                disabled={Boolean(form.id)}
                value={form.slug}
                onChange={(e) =>
                  setForm({
                    ...form,
                    slug: normalizeServiceSlug(e.target.value),
                    slugTouched: true,
                  })
                }
                placeholder="ex: reparacao-ar-condicionado"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono disabled:bg-slate-50 disabled:text-slate-500"
              />
              {form.id && (
                <p className="text-[11px] text-slate-500 mt-1">
                  O slug é fixo após criação para preservar links externos e SEO.
                </p>
              )}
            </div>
            <div className="md:col-span-4 pt-2 md:pt-5">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Publicado (visível no site público)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Introdução curta *
            </label>
            <input
              type="text"
              required
              maxLength={400}
              value={form.intro}
              onChange={(e) => setForm({ ...form, intro: e.target.value })}
              placeholder="Resumo de 1 frase mostrado nos cartões e cabeçalho da página."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descrição completa *
            </label>
            <textarea
              rows={4}
              required
              maxLength={4000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explique o âmbito técnico do serviço, diagnóstico e condições."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <ImagePickerField
            label="Imagem / Banner principal do serviço"
            value={form.defaultBannerImageUrl}
            onChange={(url) => setForm({ ...form, defaultBannerImageUrl: url })}
            getIdToken={() => user.getIdToken()}
            galleryOptions={galleryOptions}
            onUploaded={onUploaded}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Equipamentos abrangidos (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.coveredEquipmentsText}
                onChange={(e) => setForm({ ...form, coveredEquipmentsText: e.target.value })}
                placeholder={'Split residencial\nAr condicionado inverter\nCassete comercial'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Problemas avaliados (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.evaluatedProblemsText}
                onChange={(e) => setForm({ ...form, evaluatedProblemsText: e.target.value })}
                placeholder={'Falta de arrefecimento\nFugas de gás\nErro na placa electrónica'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Etapas do processo (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.processStepsText}
                onChange={(e) => setForm({ ...form, processStepsText: e.target.value })}
                placeholder={'Registo do pedido\nAvaliação técnica\nOrçamento prévio\nExecução e testes'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Benefícios / Compromissos (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.benefitsText}
                onChange={(e) => setForm({ ...form, benefitsText: e.target.value })}
                placeholder={'Diagnóstico rigoroso\nOrçamento transparente\nAcompanhamento no ERP'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Palavras-chave de ligação automática (separadas por vírgula)
              </label>
              <input
                type="text"
                value={form.matchKeywordsText}
                onChange={(e) => setForm({ ...form, matchKeywordsText: e.target.value })}
                placeholder="ex: climatização, split, inverter, frio"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-[#0B1F3A] mb-1">
                Equipamentos ligados a este serviço ({commasToArray(form.relatedEquipmentSlugsText).length} seleccionados)
              </p>
              <p className="text-[11px] text-slate-500 mb-2">
                Cada equipamento seleccionado cria uma ligação bidireccional entre a página do serviço e a página individual do equipamento.
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2 rounded-xl bg-[#F5F8FB] border border-slate-200">
                {equipments.map((eq) => {
                  const selectedList = commasToArray(form.relatedEquipmentSlugsText);
                  const checked = selectedList.includes(eq.slug);
                  return (
                    <label
                      key={eq.slug}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? selectedList.filter((s) => s !== eq.slug)
                            : [...selectedList, eq.slug];
                          setForm({ ...form, relatedEquipmentSlugsText: next.join(', ') });
                        }}
                        className="sr-only"
                      />
                      <span>{eq.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              Categorias de vídeo associadas
            </p>
            <div className="flex flex-wrap gap-2">
              {VIDEO_CATEGORIES.map((cat) => {
                const checked = form.defaultVideoCategories.includes(cat);
                return (
                  <label
                    key={cat}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                      checked
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleVideoCat(cat)}
                      className="sr-only"
                    />
                    <span>{cat}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Perguntas Frequentes (FAQ) */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0B1F3A]">
                Perguntas Frequentes ({form.faqs.length})
              </p>
              <button
                type="button"
                onClick={handleAddFaq}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar pergunta
              </button>
            </div>
            {form.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    FAQ #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFaq(idx)}
                    className="text-slate-500 hover:text-red-700 text-[11px] font-semibold cursor-pointer"
                  >
                    Remover
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={240}
                  value={faq.question}
                  onChange={(e) => handleUpdateFaq(idx, 'question', e.target.value)}
                  placeholder="Pergunta"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
                <textarea
                  rows={2}
                  maxLength={800}
                  value={faq.answer}
                  onChange={(e) => handleUpdateFaq(idx, 'answer', e.target.value)}
                  placeholder="Resposta"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
            ))}
          </div>

          {/* SEO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título SEO (opcional)
              </label>
              <input
                type="text"
                maxLength={180}
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                placeholder="Ex: Reparação de Ar Condicionado em Luanda | Ama Tec"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Descrição SEO (opcional)
              </label>
              <input
                type="text"
                maxLength={320}
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                placeholder="Resumo para Google e redes sociais."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <InlineActionBanner
            status={inlineMap['svc-save']}
            onDismiss={() => clearInline('svc-save')}
          />

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <ActionSaveButton
              status={getButtonStatus('svc-save')}
              idleLabel={form.id ? 'Guardar alterações' : 'Adicionar serviço'}
              savingLabel="A guardar..."
              successLabel="Guardado!"
              className="px-5 py-2.5 text-xs"
            />
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Filtros + Lista de Serviços */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar por nome, slug ou descrição..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
          <div className="flex items-center gap-1.5 bg-[#F5F8FB] border border-slate-200 p-1 rounded-lg w-fit">
            {[
              { id: 'all' as const, label: `Todos (${counts.total})` },
              { id: 'published' as const, label: `Publicados (${counts.published})` },
              { id: 'draft' as const, label: `Rascunhos (${counts.draft})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredServices.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-slate-300 rounded-xl">
            <p className="text-sm font-semibold text-[#0B1F3A]">
              Nenhum serviço encontrado
            </p>
            <p className="text-xs text-slate-500">
              {effectiveServices.length === 0
                ? 'Adicione um novo serviço ou clique em "Repor 10 padrão".'
                : 'Ajuste a pesquisa ou o filtro seleccionado.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredServices.map((svc) => {
              const id = svc.id || svc.slug;
              const isPublished = svc.published !== false;
              const isBusy = busyId === id;
              const isConfirmingDelete = confirmDeleteId === id;

              return (
                <div
                  key={id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-20 h-14 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                      {isSafeImageUrl(svc.defaultBannerImageUrl) && (
                        <img
                          src={svc.defaultBannerImageUrl}
                          alt={svc.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#123E68] tabular-nums">
                          {svc.number}.
                        </span>
                        <h3 className="text-sm font-bold text-[#0B1F3A] truncate">
                          {svc.title}
                        </h3>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {isPublished ? 'Publicado' : 'Rascunho'}
                        </span>
                        {svc.isDefaultSource && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200">
                            Padrão
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-1">{svc.intro}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        /servicos/{svc.slug} · {(svc.coveredEquipments || []).length} equipamentos · {(svc.faqs || []).length} FAQ
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200">
                        <span className="text-xs font-semibold text-red-900">
                          Apagar este serviço?
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(svc)}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                        >
                          {isBusy ? 'A apagar...' : 'Confirmar'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        <Link
                          to={`/servicos/${svc.slug}?aba=imagens`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#123E68] hover:bg-slate-50"
                          title="Abrir aba de fotos realizadas deste serviço"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Fotos</span>
                        </Link>
                        <Link
                          to={`/servicos/${svc.slug}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#123E68] hover:bg-slate-50"
                          title="Abrir página pública do serviço"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Ver</span>
                        </Link>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditForm(svc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleTogglePublish(svc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          title={isPublished ? 'Ocultar do site público' : 'Publicar no site público'}
                        >
                          {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span className="hidden sm:inline">{isPublished ? 'Ocultar' : 'Publicar'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Apagar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
