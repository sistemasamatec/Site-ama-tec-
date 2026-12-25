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
import { EQUIPMENT_CATALOG, EQUIPMENT_CATEGORIES, type EquipmentCategoryId } from '../data/catalog';
import {
  defaultEquipmentToRecord,
  deleteEquipmentItemAdmin,
  normalizeServiceSlug,
  recordEquipmentAuditLogAdmin,
  saveEquipmentItemAdmin,
  seedDefaultEquipmentsToFirestoreAdmin,
  toggleEquipmentPublishAdmin,
  updateEquipmentItemAdmin,
} from '../lib/erpService';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import type { EquipmentItemRecord, ServiceItemRecord } from '../types/erp';

interface AdminEquipmentsCrudTabProps {
  user: User;
  dbEquipments: EquipmentItemRecord[];
  equipmentsManaged: boolean;
  services: ServiceItemRecord[];
  galleryOptions: GalleryImageOption[];
  onUploaded: () => void;
  onFeedback: (message: string, variant?: 'success' | 'error') => void;
}

interface EquipmentFormState {
  id: string | null;
  slug: string;
  name: string;
  categoryId: EquipmentCategoryId;
  shortDescription: string;
  detailedDescription: string;
  imageUrl: string;
  coveredTypesText: string;
  commonProblemsText: string;
  availableServicesText: string;
  serviceSlugs: string[];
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

function getCatLabel(catId: EquipmentCategoryId): string {
  return EQUIPMENT_CATEGORIES.find((c) => c.id === catId)?.label || 'Equipamentos Domésticos';
}

function buildEmptyForm(): EquipmentFormState {
  return {
    id: null,
    slug: '',
    name: '',
    categoryId: 'domesticos',
    shortDescription: '',
    detailedDescription: '',
    imageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    coveredTypesText: '',
    commonProblemsText: '',
    availableServicesText: '',
    serviceSlugs: [],
    seoTitle: '',
    seoDescription: '',
    published: true,
    slugTouched: false,
  };
}

function equipmentToForm(eq: EquipmentItemRecord): EquipmentFormState {
  return {
    id: eq.id || eq.slug,
    slug: eq.slug,
    name: eq.name,
    categoryId: eq.categoryId,
    shortDescription: eq.shortDescription,
    detailedDescription: eq.detailedDescription,
    imageUrl: eq.imageUrl || '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    coveredTypesText: (eq.coveredTypes || []).join('\n'),
    commonProblemsText: (eq.commonProblems || []).join('\n'),
    availableServicesText: (eq.availableServices || []).join('\n'),
    serviceSlugs: Array.isArray(eq.serviceSlugs) ? [...eq.serviceSlugs] : [],
    seoTitle: eq.seoTitle || '',
    seoDescription: eq.seoDescription || '',
    published: eq.published !== false,
    slugTouched: true,
  };
}

export function AdminEquipmentsCrudTab({
  user,
  dbEquipments,
  equipmentsManaged,
  services,
  galleryOptions,
  onUploaded,
  onFeedback,
}: AdminEquipmentsCrudTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EquipmentCategoryId | 'todos'>('todos');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<EquipmentFormState | null>(null);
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

  const effectiveEquipments = useMemo<EquipmentItemRecord[]>(() => {
    if (equipmentsManaged) {
      return dbEquipments;
    }
    return EQUIPMENT_CATALOG.map((e) => defaultEquipmentToRecord(e));
  }, [dbEquipments, equipmentsManaged]);

  const counts = useMemo(() => {
    const published = effectiveEquipments.filter((e) => e.published !== false).length;
    return {
      total: effectiveEquipments.length,
      published,
      draft: effectiveEquipments.length - published,
    };
  }, [effectiveEquipments]);

  const filtered = useMemo(() => {
    const q = searchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return effectiveEquipments.filter((eq) => {
      if (categoryFilter !== 'todos' && eq.categoryId !== categoryFilter) return false;
      if (statusFilter === 'published' && eq.published === false) return false;
      if (statusFilter === 'draft' && eq.published !== false) return false;
      if (!q) return true;
      const hay = `${eq.name} ${eq.slug} ${eq.categoryLabel} ${eq.shortDescription}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [effectiveEquipments, searchQuery, categoryFilter, statusFilter]);

  const openCreateForm = () => {
    clearInline('eq-save');
    setForm(buildEmptyForm());
    setFormOpen(true);
    setConfirmDeleteId(null);
  };

  const openEditForm = (eq: EquipmentItemRecord) => {
    clearInline('eq-save');
    setForm(equipmentToForm(eq));
    setFormOpen(true);
    setConfirmDeleteId(null);
  };

  const closeForm = () => {
    setFormOpen(false);
    setForm(null);
    clearInline('eq-save');
  };

  const toggleServiceLink = (slug: string) => {
    if (!form) return;
    const exists = form.serviceSlugs.includes(slug);
    setForm({
      ...form,
      serviceSlugs: exists
        ? form.serviceSlugs.filter((s) => s !== slug)
        : [...form.serviceSlugs, slug],
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const name = form.name.trim();
    const shortDescription = form.shortDescription.trim();
    const detailedDescription = form.detailedDescription.trim();
    const slug = normalizeServiceSlug(form.slug || name);

    if (name.length < 2) {
      markError('eq-save', 'Indique o nome do equipamento (mín. 2 caracteres).');
      return;
    }
    if (!slug || slug.length < 2) {
      markError('eq-save', 'Defina um slug válido para o URL.');
      return;
    }
    if (shortDescription.length < 5) {
      markError('eq-save', 'Indique uma descrição curta (mín. 5 caracteres).');
      return;
    }
    if (detailedDescription.length < 10) {
      markError('eq-save', 'Indique uma descrição técnica detalhada (mín. 10 caracteres).');
      return;
    }

    startAction('eq-save');
    try {
      const payload = {
        slug,
        name,
        categoryId: form.categoryId,
        categoryLabel: getCatLabel(form.categoryId),
        shortDescription,
        detailedDescription,
        imageUrl: form.imageUrl.trim(),
        coveredTypes: linesToArray(form.coveredTypesText),
        commonProblems: linesToArray(form.commonProblemsText),
        availableServices: linesToArray(form.availableServicesText),
        serviceSlugs: form.serviceSlugs,
        seoTitle: form.seoTitle.trim() || `Reparação de ${name} em Luanda | Ama Tec`,
        seoDescription: form.seoDescription.trim() || shortDescription,
        published: form.published,
      };

      if (!equipmentsManaged && dbEquipments.length === 0) {
        await seedDefaultEquipmentsToFirestoreAdmin();
      }

      const existsInDb = Boolean(form.id && dbEquipments.some((d) => (d.id || d.slug) === form.id));
      if (form.id && existsInDb) {
        await updateEquipmentItemAdmin(form.id, payload);
        await recordEquipmentAuditLogAdmin(
          user.uid,
          user.email || undefined,
          form.id,
          'UPDATE',
          `Equipamento actualizado: ${name} (${form.id})`
        );
        markSuccess('eq-save', `Equipamento "${name}" actualizado com sucesso.`);
        onFeedback(`Equipamento "${name}" actualizado.`);
      } else {
        const createdId = await saveEquipmentItemAdmin({ ...payload, id: form.id || slug });
        await recordEquipmentAuditLogAdmin(
          user.uid,
          user.email || undefined,
          createdId,
          'CREATE',
          `Equipamento criado: ${name} (${createdId})`
        );
        markSuccess('eq-save', `Equipamento "${name}" guardado com sucesso.`);
        onFeedback(`Equipamento "${name}" guardado.`);
      }
      setFormOpen(false);
      setForm(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao guardar equipamento.';
      markError('eq-save', msg);
      onFeedback(msg, 'error');
    }
  };

  const handleTogglePublish = async (eq: EquipmentItemRecord) => {
    const id = eq.id || eq.slug;
    const nextPub = eq.published === false;
    setBusyId(id);
    try {
      if (!equipmentsManaged && dbEquipments.length === 0) {
        await seedDefaultEquipmentsToFirestoreAdmin();
      }
      await toggleEquipmentPublishAdmin(id, nextPub);
      await recordEquipmentAuditLogAdmin(
        user.uid,
        user.email || undefined,
        id,
        nextPub ? 'PUBLISH' : 'UNPUBLISH',
        `Equipamento ${nextPub ? 'publicado' : 'ocultado'}: ${eq.name}`
      );
      onFeedback(`"${eq.name}" ${nextPub ? 'publicado no site' : 'movido para rascunho'}.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Falha ao alterar estado.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (eq: EquipmentItemRecord) => {
    const id = eq.id || eq.slug;
    setBusyId(id);
    try {
      if (!equipmentsManaged && dbEquipments.length === 0) {
        await seedDefaultEquipmentsToFirestoreAdmin(eq.slug);
      } else {
        await deleteEquipmentItemAdmin(id);
      }
      await recordEquipmentAuditLogAdmin(
        user.uid,
        user.email || undefined,
        id,
        'DELETE',
        `Equipamento apagado: ${eq.name} (${id})`
      );
      setConfirmDeleteId(null);
      onFeedback(`Equipamento "${eq.name}" apagado.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Falha ao apagar equipamento.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDefaults = async () => {
    setBusyId('seed-all');
    try {
      const total = await seedDefaultEquipmentsToFirestoreAdmin();
      await recordEquipmentAuditLogAdmin(
        user.uid,
        user.email || undefined,
        'equipments_seed',
        'SEED_DEFAULTS',
        `Sincronizados ${total} equipamentos padrão no Firestore.`
      );
      setConfirmSeedOpen(false);
      onFeedback(`${total} equipamentos padrão sincronizados no Firestore.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Falha ao sincronizar equipamentos.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#0B1F3A]">
            Equipamentos · Páginas Individuais ({counts.total})
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Cada equipamento mantém a sua página SEO dedicada (<span className="font-mono">/equipamentos/slug</span>), com a mesma estrutura dos Serviços: <strong>Banner principal</strong>, <strong>Visão Geral</strong>, <strong>Imagens de Serviços Feitos</strong> e <strong>Vídeos</strong> — ligada aos serviços correspondentes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmSeedOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Repor 33 padrão</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo equipamento</span>
          </button>
        </div>
      </div>

      {confirmSeedOpen && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-950 font-medium">
            Esta acção grava os 33 equipamentos oficiais Ama Tec no Firestore (mantendo páginas novas que tenha criado com outros slugs). Deseja continuar?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyId === 'seed-all'}
              onClick={() => void handleSeedDefaults()}
              className="px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busyId === 'seed-all' ? 'A sincronizar...' : 'Confirmar sincronização'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmSeedOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {formOpen && form && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#123E68]/30 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0B1F3A]">
              {form.id ? `Editar equipamento: ${form.name}` : 'Adicionar novo equipamento'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Fechar formulário"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome do equipamento *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({
                    ...form,
                    name: val,
                    slug: form.slugTouched || form.id ? form.slug : normalizeServiceSlug(val),
                  });
                }}
                placeholder="Ex: Televisores"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Categoria *
              </label>
              <select
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value as EquipmentCategoryId })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {EQUIPMENT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3 flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Publicado no site</span>
              </label>
            </div>
          </div>

          <div>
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
              placeholder="ex: televisores"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descrição curta (banner e cartão) *
            </label>
            <input
              type="text"
              required
              maxLength={320}
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              placeholder="Resumo de 1 frase exibido no catálogo e no banner da página."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descrição técnica detalhada *
            </label>
            <textarea
              rows={3}
              required
              maxLength={3000}
              value={form.detailedDescription}
              onChange={(e) => setForm({ ...form, detailedDescription: e.target.value })}
              placeholder="Explicação técnica completa apresentada na aba Visão Geral."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <ImagePickerField
            label="Imagem / Banner principal do equipamento"
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            getIdToken={() => user.getIdToken()}
            galleryOptions={galleryOptions}
            onUploaded={onUploaded}
          />

          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-[#0B1F3A] mb-2">
              Serviços associados ({form.serviceSlugs.length} seleccionados)
            </p>
            <p className="text-[11px] text-slate-500 mb-2.5">
              Define a ligação directa entre esta página de equipamento e as páginas de Serviços correspondentes.
            </p>
            <div className="flex flex-wrap gap-2">
              {services.map((svc) => {
                const checked = form.serviceSlugs.includes(svc.slug);
                return (
                  <label
                    key={svc.slug}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleServiceLink(svc.slug)}
                      className="sr-only"
                    />
                    <span>
                      {svc.number}. {svc.shortTitle}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tipos abrangidos (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.coveredTypesText}
                onChange={(e) => setForm({ ...form, coveredTypesText: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Problemas avaliados (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.commonProblemsText}
                onChange={(e) => setForm({ ...form, commonProblemsText: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Serviços executados (1 por linha)
              </label>
              <textarea
                rows={4}
                value={form.availableServicesText}
                onChange={(e) => setForm({ ...form, availableServicesText: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título SEO (opcional)
              </label>
              <input
                type="text"
                maxLength={180}
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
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
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <InlineActionBanner
            status={inlineMap['eq-save']}
            onDismiss={() => clearInline('eq-save')}
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ActionSaveButton
              status={getButtonStatus('eq-save')}
              idleLabel={form.id ? 'Guardar alterações' : 'Adicionar equipamento'}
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

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F8FB] border border-slate-200 p-1 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setCategoryFilter('todos')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                categoryFilter === 'todos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todos ({counts.total})
            </button>
            {EQUIPMENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {cat.label.replace('Equipamentos ', '')}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar equipamento..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">Todos ({counts.total})</option>
              <option value="published">Publicados ({counts.published})</option>
              <option value="draft">Rascunhos ({counts.draft})</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-slate-300 rounded-xl">
            <p className="text-sm font-semibold text-[#0B1F3A]">Nenhum equipamento encontrado</p>
            <p className="text-xs text-slate-500">Ajuste os filtros ou adicione um novo equipamento.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((eq) => {
              const id = eq.id || eq.slug;
              const isPublished = eq.published !== false;
              const isBusy = busyId === id;
              const isConfirmingDelete = confirmDeleteId === id;

              return (
                <div
                  key={id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-20 h-14 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                      {isSafeImageUrl(eq.imageUrl) && (
                        <img
                          src={eq.imageUrl}
                          alt={eq.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#0B1F3A] truncate">{eq.name}</h3>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#F5F8FB] text-[#123E68] border border-slate-200">
                          {eq.categoryLabel.replace('Equipamentos ', '')}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {isPublished ? 'Publicado' : 'Rascunho'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-1">{eq.shortDescription}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        /equipamentos/{eq.slug} · {(eq.serviceSlugs || []).length} serviços ligados
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200">
                        <span className="text-xs font-semibold text-red-900">Apagar?</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(eq)}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                        >
                          {isBusy ? 'A apagar...' : 'Confirmar'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        <Link
                          to={`/equipamentos/${eq.slug}?aba=imagens`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#123E68] hover:bg-slate-50"
                          title="Abrir aba de fotos realizadas deste equipamento"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Fotos</span>
                        </Link>
                        <Link
                          to={`/equipamentos/${eq.slug}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#123E68] hover:bg-slate-50"
                          title="Abrir página pública do equipamento"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditForm(eq)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleTogglePublish(eq)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          title={isPublished ? 'Ocultar do site' : 'Publicar no site'}
                        >
                          {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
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
