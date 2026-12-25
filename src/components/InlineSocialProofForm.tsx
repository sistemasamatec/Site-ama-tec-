import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Link2, Plus, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { saveSocialProofItemAdmin } from '../lib/erpService';
import { ImagePickerField } from './ImagePickerField';
import { SOCIAL_PROOF_PLATFORMS, SOCIAL_PROOF_TYPE_LABELS } from './SocialProofCard';
import {
  ActionSaveButton,
  InlineActionBanner,
  useActionFeedbackRegistry,
} from './ActionFeedback';
import type { SocialProofPlatform, SocialProofType } from '../types/erp';

interface InlineSocialProofFormProps {
  defaultServiceSlug?: string;
  defaultEquipmentSlug?: string;
  contextLabel: string;
}

export function InlineSocialProofForm({
  defaultServiceSlug = '',
  defaultEquipmentSlug = '',
  contextLabel,
}: InlineSocialProofFormProps) {
  const { user, isAdmin, services, equipments } = useAppContext();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<SocialProofPlatform>('Instagram');
  const [proofType, setProofType] = useState<SocialProofType>('post');
  const [postUrl, setPostUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [authorLabel, setAuthorLabel] = useState('');
  const [publishedDate, setPublishedDate] = useState(() => new Date().toISOString().slice(0, 7));
  const [serviceSlug, setServiceSlug] = useState(defaultServiceSlug);
  const [equipmentSlug, setEquipmentSlug] = useState(defaultEquipmentSlug);

  const {
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  } = useActionFeedbackRegistry();

  if (!user || !isAdmin) return null;

  const handleToggle = () => {
    if (!open) {
      setServiceSlug(defaultServiceSlug);
      setEquipmentSlug(defaultEquipmentSlug);
      clearInline('inline-sp');
    }
    setOpen((prev) => !prev);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      markError('inline-sp', 'Indique um título para a prova social.');
      return;
    }
    if (!postUrl.trim() && !imageUrl.trim()) {
      markError('inline-sp', 'Insira o link da publicação na rede social ou carregue uma imagem/captura.');
      return;
    }

    startAction('inline-sp');
    try {
      await saveSocialProofItemAdmin({
        title: title.trim(),
        platform,
        proofType,
        postUrl: postUrl.trim(),
        imageUrl: imageUrl.trim(),
        excerpt: excerpt.trim(),
        authorLabel: authorLabel.trim(),
        publishedDate: publishedDate.trim() || new Date().toISOString().slice(0, 7),
        serviceSlug: serviceSlug.trim(),
        equipmentSlug: equipmentSlug.trim(),
        published: true,
      });

      setTitle('');
      setPostUrl('');
      setImageUrl('');
      setExcerpt('');
      setAuthorLabel('');
      markSuccess('inline-sp', 'Prova social publicada com sucesso.');
      showToast({
        variant: 'success',
        title: 'Prova social publicada',
        description: `Adicionada em ${contextLabel}.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao publicar prova social.';
      markError('inline-sp', msg);
      showToast({ variant: 'error', title: 'Erro ao publicar prova social', description: msg });
    }
  };

  return (
    <div className="bg-white border border-[#123E68]/30 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={handleToggle}
        className="w-full px-5 py-4 flex items-center justify-between gap-4 bg-[#F5F8FB] hover:bg-[#EDF2F7] transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-[#F2B84B] flex items-center justify-center shrink-0">
            <Link2 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0B1F3A]">
              Acrescentar link ou arquivo de prova social
            </p>
            <p className="text-xs text-slate-600 truncate">
              Modo administrador — publique posts, reels ou avaliações das redes em &ldquo;{contextLabel}&rdquo;
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold shrink-0">
          {open ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Fechar
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              Adicionar
            </>
          )}
        </span>
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Cole o link da publicação original e/ou carregue a captura de ecrã ou imagem dos arquivos das redes (sem telefones ou dados privados).
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
              aria-label="Fechar formulário"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título / Destaque *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Feedback após reparação de forno industrial"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rede / Origem *
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialProofPlatform)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {SOCIAL_PROOF_PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Formato *
              </label>
              <select
                value={proofType}
                onChange={(e) => setProofType(e.target.value as SocialProofType)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {(Object.entries(SOCIAL_PROOF_TYPE_LABELS) as [SocialProofType, string][]).map(
                  ([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Link da publicação / arquivo na rede social (HTTPS)
              </label>
              <input
                type="url"
                maxLength={500}
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://www.instagram.com/p/... ou facebook.com/..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Data (AAAA-MM) *
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                placeholder="2026-12"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Serviço associado
              </label>
              <select
                value={serviceSlug}
                onChange={(e) => setServiceSlug(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Geral (todas as páginas)</option>
                {services.map((svc) => (
                  <option key={svc.slug} value={svc.slug}>
                    {svc.number}. {svc.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Equipamento associado (33 páginas)
              </label>
              <select
                value={equipmentSlug}
                onChange={(e) => setEquipmentSlug(e.target.value)}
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
            label="Imagem / captura das redes sociais (opcional se tiver link)"
            value={imageUrl}
            onChange={setImageUrl}
            getIdToken={() => user.getIdToken()}
            galleryOptions={[]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Perfil / Nome público (opcional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={authorLabel}
                onChange={(e) => setAuthorLabel(e.target.value)}
                placeholder="Ex: @amatec.ao ou Cliente Luanda"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resumo / Citação (opcional)
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Legenda da publicação ou comentário autorizado do cliente."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <InlineActionBanner
            status={inlineMap['inline-sp']}
            onDismiss={() => clearInline('inline-sp')}
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ActionSaveButton
              status={getButtonStatus('inline-sp')}
              idleLabel="Publicar prova social"
              savingLabel="A publicar..."
              successLabel="Publicada!"
              className="px-4 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
