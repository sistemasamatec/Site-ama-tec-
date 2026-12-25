import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ImagePickerField, type GalleryImageOption } from './ImagePickerField';
import { SocialBrandIcon } from './SocialBrandIcons';
import { SOCIAL_PROOF_PLATFORMS, SOCIAL_PROOF_TYPE_LABELS } from './SocialProofCard';
import {
  ActionSaveButton,
  InlineActionBanner,
  useActionFeedbackRegistry,
} from './ActionFeedback';
import {
  deleteSocialProofItemAdmin,
  recordSocialProofAuditLogAdmin,
  saveSocialProofItemAdmin,
  toggleSocialProofPublishAdmin,
  updateSocialProofItemAdmin,
} from '../lib/erpService';
import { isSafeImageUrl, safeExternalHref } from '../lib/mediaHelpers';
import type {
  EquipmentItemRecord,
  ServiceItemRecord,
  SocialProofItemRecord,
  SocialProofPlatform,
  SocialProofType,
} from '../types/erp';

interface AdminSocialProofTabProps {
  user: User;
  items: SocialProofItemRecord[];
  services: ServiceItemRecord[];
  equipments: EquipmentItemRecord[];
  galleryOptions: GalleryImageOption[];
  onUploaded: () => void;
  onFeedback: (message: string, variant?: 'success' | 'error') => void;
}

interface FormState {
  id: string | null;
  title: string;
  platform: SocialProofPlatform;
  proofType: SocialProofType;
  postUrl: string;
  imageUrl: string;
  excerpt: string;
  authorLabel: string;
  publishedDate: string;
  serviceSlug: string;
  equipmentSlug: string;
  published: boolean;
}

function emptyForm(): FormState {
  return {
    id: null,
    title: '',
    platform: 'Instagram',
    proofType: 'post',
    postUrl: '',
    imageUrl: '',
    excerpt: '',
    authorLabel: '',
    publishedDate: new Date().toISOString().slice(0, 7),
    serviceSlug: '',
    equipmentSlug: '',
    published: true,
  };
}

export function AdminSocialProofTab({
  user,
  items,
  services,
  equipments,
  galleryOptions,
  onUploaded,
  onFeedback,
}: AdminSocialProofTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<SocialProofPlatform | 'todos'>('todos');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  } = useActionFeedbackRegistry();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (platformFilter !== 'todos' && item.platform !== platformFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.excerpt || '').toLowerCase().includes(q) ||
        (item.authorLabel || '').toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, platformFilter]);

  const openCreate = () => {
    clearInline('sp-save');
    setForm(emptyForm());
    setFormOpen(true);
    setConfirmDeleteId(null);
  };

  const openEdit = (item: SocialProofItemRecord) => {
    clearInline('sp-save');
    setForm({
      id: item.id || null,
      title: item.title,
      platform: item.platform,
      proofType: item.proofType,
      postUrl: item.postUrl || '',
      imageUrl: item.imageUrl || '',
      excerpt: item.excerpt || '',
      authorLabel: item.authorLabel || '',
      publishedDate: item.publishedDate || new Date().toISOString().slice(0, 7),
      serviceSlug: item.serviceSlug || '',
      equipmentSlug: item.equipmentSlug || '',
      published: item.published !== false,
    });
    setFormOpen(true);
    setConfirmDeleteId(null);
  };

  const closeForm = () => {
    setFormOpen(false);
    setForm(null);
    clearInline('sp-save');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    if (form.title.trim().length < 2) {
      markError('sp-save', 'Indique um título válido (mín. 2 caracteres).');
      return;
    }
    if (!form.postUrl.trim() && !form.imageUrl.trim()) {
      markError('sp-save', 'Insira o link da rede social ou carregue uma imagem/captura.');
      return;
    }

    startAction('sp-save');
    try {
      const payload = {
        title: form.title.trim(),
        platform: form.platform,
        proofType: form.proofType,
        postUrl: form.postUrl.trim(),
        imageUrl: form.imageUrl.trim(),
        excerpt: form.excerpt.trim(),
        authorLabel: form.authorLabel.trim(),
        publishedDate: form.publishedDate.trim() || new Date().toISOString().slice(0, 7),
        serviceSlug: form.serviceSlug.trim(),
        equipmentSlug: form.equipmentSlug.trim(),
        published: form.published,
      };

      if (form.id) {
        await updateSocialProofItemAdmin(form.id, payload);
        await recordSocialProofAuditLogAdmin(
          user.uid,
          user.email || undefined,
          form.id,
          'UPDATE',
          `Prova social actualizada: ${payload.title} (${payload.platform})`
        );
        markSuccess('sp-save', `Prova social "${payload.title}" actualizada.`);
        onFeedback(`Prova social "${payload.title}" actualizada.`);
      } else {
        const createdId = await saveSocialProofItemAdmin(payload);
        await recordSocialProofAuditLogAdmin(
          user.uid,
          user.email || undefined,
          createdId,
          'CREATE',
          `Prova social criada: ${payload.title} (${payload.platform})`
        );
        markSuccess('sp-save', `Prova social "${payload.title}" publicada.`);
        onFeedback(`Prova social "${payload.title}" adicionada.`);
      }
      setFormOpen(false);
      setForm(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao guardar prova social.';
      markError('sp-save', msg);
      onFeedback(msg, 'error');
    }
  };

  const handleTogglePublish = async (item: SocialProofItemRecord) => {
    if (!item.id) return;
    const next = item.published === false;
    setBusyId(item.id);
    try {
      await toggleSocialProofPublishAdmin(item.id, next);
      await recordSocialProofAuditLogAdmin(
        user.uid,
        user.email || undefined,
        item.id,
        next ? 'PUBLISH' : 'UNPUBLISH',
        `Prova social ${next ? 'publicada' : 'ocultada'}: ${item.title}`
      );
      onFeedback(`"${item.title}" ${next ? 'publicada' : 'movida para rascunho'}.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao alterar estado.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: SocialProofItemRecord) => {
    if (!item.id) return;
    setBusyId(item.id);
    try {
      await deleteSocialProofItemAdmin(item.id);
      await recordSocialProofAuditLogAdmin(
        user.uid,
        user.email || undefined,
        item.id,
        'DELETE',
        `Prova social apagada: ${item.title}`
      );
      setConfirmDeleteId(null);
      onFeedback(`Prova social "${item.title}" apagada.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao apagar prova social.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[#123E68]" />
            <span>Prova Social · Links & Arquivos das Redes ({items.length})</span>
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Reúna publicações reais, reels, avaliações e capturas de ecrã do Instagram, Facebook, TikTok, YouTube, LinkedIn, Google ou WhatsApp. Cada item aparece na aba <strong>Prova Social</strong> da Galeria, e nos Serviços ou Equipamentos associados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/portfolio?aba=prova-social"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            <span>Ver aba no site</span>
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova prova social</span>
          </button>
        </div>
      </div>

      {formOpen && form && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#123E68]/30 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0B1F3A]">
              {form.id ? `Editar prova social: ${form.title}` : 'Adicionar prova social das redes'}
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

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título / Destaque *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex: Reel — Reparação de placa inverter Samsung"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rede / Origem *
              </label>
              <select
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value as SocialProofPlatform })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {SOCIAL_PROOF_PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Formato *
              </label>
              <select
                value={form.proofType}
                onChange={(e) => setForm({ ...form, proofType: e.target.value as SocialProofType })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {(Object.entries(SOCIAL_PROOF_TYPE_LABELS) as [SocialProofType, string][]).map(
                  ([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  )
                )}
              </select>
            </div>
            <div className="md:col-span-2 flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Publicado</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Link original na rede social (HTTPS)
              </label>
              <input
                type="url"
                maxLength={500}
                value={form.postUrl}
                onChange={(e) => setForm({ ...form, postUrl: e.target.value })}
                placeholder="https://www.instagram.com/p/... ou facebook.com/..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Perfil / Nome público
              </label>
              <input
                type="text"
                maxLength={80}
                value={form.authorLabel}
                onChange={(e) => setForm({ ...form, authorLabel: e.target.value })}
                placeholder="Ex: @amatec.ao"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Data (AAAA-MM) *
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={form.publishedDate}
                onChange={(e) => setForm({ ...form, publishedDate: e.target.value })}
                placeholder="2026-12"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Serviço associado (opcional)
              </label>
              <select
                value={form.serviceSlug}
                onChange={(e) => setForm({ ...form, serviceSlug: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Geral (exibido na galeria e páginas ligadas)</option>
                {services.map((svc) => (
                  <option key={svc.slug} value={svc.slug}>
                    {svc.number}. {svc.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Equipamento associado (opcional — 33 páginas)
              </label>
              <select
                value={form.equipmentSlug}
                onChange={(e) => setForm({ ...form, equipmentSlug: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Nenhum específico</option>
                {equipments.map((eq) => (
                  <option key={eq.slug} value={eq.slug}>
                    {eq.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ImagePickerField
            label="Imagem / captura de ecrã retirada das redes (opcional se tiver link)"
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            getIdToken={() => user.getIdToken()}
            galleryOptions={galleryOptions}
            onUploaded={onUploaded}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Resumo / Legenda / Citação autorizada (opcional)
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="Texto breve retirado do post ou comentário autorizado do cliente (sem telefones ou dados privados)."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>

          <InlineActionBanner
            status={inlineMap['sp-save']}
            onDismiss={() => clearInline('sp-save')}
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ActionSaveButton
              status={getButtonStatus('sp-save')}
              idleLabel={form.id ? 'Guardar alterações' : 'Publicar prova social'}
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
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F8FB] border border-slate-200 p-1 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setPlatformFilter('todos')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                platformFilter === 'todos'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todas ({items.length})
            </button>
            {SOCIAL_PROOF_PLATFORMS.map((p) => {
              const count = items.filter((i) => i.platform === p).length;
              if (count === 0 && platformFilter !== p) return null;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatformFilter(p)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    platformFilter === p
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  <SocialBrandIcon
                    platform={p}
                    tone={platformFilter === p ? 'current' : 'brand'}
                    className="w-3.5 h-3.5 shrink-0"
                  />
                  <span>
                    {p} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar prova social..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-slate-300 rounded-xl">
            <p className="text-sm font-semibold text-[#0B1F3A]">
              Nenhuma prova social publicada ainda
            </p>
            <p className="text-xs text-slate-500">
              Clique em &ldquo;Nova prova social&rdquo; para adicionar links ou capturas das suas redes sociais.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const id = item.id || item.title;
              const isPublished = item.published !== false;
              const isBusy = busyId === item.id;
              const safeUrl = safeExternalHref(item.postUrl);

              return (
                <div
                  key={id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-20 h-14 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.imageUrl && isSafeImageUrl(item.imageUrl) ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <SocialBrandIcon platform={item.platform} className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68]">
                          <SocialBrandIcon platform={item.platform} className="w-3.5 h-3.5" />
                          {item.platform}
                        </span>
                        <h3 className="text-sm font-bold text-[#0B1F3A] truncate">{item.title}</h3>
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
                      {item.excerpt && (
                        <p className="text-xs text-slate-600 line-clamp-1">{item.excerpt}</p>
                      )}
                      <p className="text-[11px] text-slate-500">
                        {SOCIAL_PROOF_TYPE_LABELS[item.proofType]} ·{' '}
                        <span className="tabular-nums">{item.publishedDate}</span>
                        {item.serviceSlug ? ` · Serviço: ${item.serviceSlug}` : ''}
                        {item.equipmentSlug ? ` · Equip.: ${item.equipmentSlug}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200">
                        <span className="text-xs font-semibold text-red-900">Apagar?</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(item)}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#123E68] hover:bg-slate-50"
                            title="Abrir publicação na rede social"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Link</span>
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleTogglePublish(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => item.id && setConfirmDeleteId(item.id)}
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
