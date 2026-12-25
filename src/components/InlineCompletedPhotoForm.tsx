import React, { useMemo, useState } from 'react';
import { Camera, ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { savePortfolioItemAdmin } from '../lib/erpService';
import { ImagePickerField } from './ImagePickerField';
import {
  ActionSaveButton,
  InlineActionBanner,
  useActionFeedbackRegistry,
} from './ActionFeedback';

interface InlineCompletedPhotoFormProps {
  defaultServiceSlug?: string;
  defaultEquipmentSlug?: string;
  contextLabel: string;
}

export function InlineCompletedPhotoForm({
  defaultServiceSlug = '',
  defaultEquipmentSlug = '',
  contextLabel,
}: InlineCompletedPhotoFormProps) {
  const { user, isAdmin, services, equipments } = useAppContext();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);

  const [equipmentName, setEquipmentName] = useState('');
  const [brand, setBrand] = useState('');
  const [serviceDate, setServiceDate] = useState(() => new Date().toISOString().slice(0, 7));
  const [serviceSlug, setServiceSlug] = useState(defaultServiceSlug);
  const [equipmentSlug, setEquipmentSlug] = useState(defaultEquipmentSlug);
  const [problemIdentified, setProblemIdentified] = useState('');
  const [interventionExecuted, setInterventionExecuted] = useState('');
  const [resultSummary, setResultSummary] = useState('');
  const [beforeNote, setBeforeNote] = useState('');
  const [afterNote, setAfterNote] = useState('');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/portfolio_pcb_repair_1796190590033.jpg');

  const {
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  } = useActionFeedbackRegistry();

  const defaultEquipTitle = useMemo(() => {
    if (!defaultEquipmentSlug) return '';
    return equipments.find((e) => e.slug === defaultEquipmentSlug)?.name || '';
  }, [defaultEquipmentSlug, equipments]);

  if (!user || !isAdmin) return null;

  const handleToggle = () => {
    if (!open) {
      setServiceSlug(defaultServiceSlug);
      setEquipmentSlug(defaultEquipmentSlug);
      if (!equipmentName && defaultEquipTitle) {
        setEquipmentName(defaultEquipTitle);
      }
      clearInline('inline-photo');
    }
    setOpen((prev) => !prev);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (equipmentName.trim().length < 2) {
      markError('inline-photo', 'Indique o nome do equipamento intervencionado.');
      return;
    }
    if (problemIdentified.trim().length < 5 || interventionExecuted.trim().length < 5 || resultSummary.trim().length < 5) {
      markError('inline-photo', 'Preencha o problema, a intervenção e o resultado (mín. 5 caracteres cada).');
      return;
    }

    startAction('inline-photo');
    try {
      await savePortfolioItemAdmin({
        equipmentName: equipmentName.trim(),
        brand: brand.trim(),
        serviceSlug: serviceSlug.trim(),
        equipmentSlug: equipmentSlug.trim(),
        problemIdentified: problemIdentified.trim(),
        interventionExecuted: interventionExecuted.trim(),
        resultSummary: resultSummary.trim(),
        serviceDate: serviceDate.trim() || new Date().toISOString().slice(0, 7),
        beforeNote: beforeNote.trim(),
        afterNote: afterNote.trim(),
        imageUrl: imageUrl.trim(),
        published: true,
      });

      setEquipmentName(defaultEquipTitle || '');
      setBrand('');
      setProblemIdentified('');
      setInterventionExecuted('');
      setResultSummary('');
      setBeforeNote('');
      setAfterNote('');
      setImageUrl('/src/assets/images/portfolio_pcb_repair_1796190590033.jpg');
      markSuccess('inline-photo', 'Fotografia do serviço realizado publicada com sucesso.');
      showToast({
        variant: 'success',
        title: 'Foto publicada',
        description: `Adicionada à galeria de ${contextLabel}.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao publicar fotografia.';
      markError('inline-photo', msg);
      showToast({ variant: 'error', title: 'Erro ao publicar foto', description: msg });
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
            <Camera className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0B1F3A]">
              Acrescentar foto de serviço realizado
            </p>
            <p className="text-xs text-slate-600 truncate">
              Modo administrador — publique directamente em &ldquo;{contextLabel}&rdquo;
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
              Adicionar foto
            </>
          )}
        </span>
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Sem dados pessoais, telefones ou números de série privados de clientes.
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Equipamento intervencionado *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={equipmentName}
                onChange={(e) => setEquipmentName(e.target.value)}
                placeholder="Ex: Smart TV LED 55&quot;"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Marca / Segmento
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Ex: Samsung"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data (AAAA-MM) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  placeholder="2026-12"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                />
              </div>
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
                <option value="">Automático / Geral</option>
                {services.map((svc) => (
                  <option key={svc.slug} value={svc.slug}>
                    {svc.number}. {svc.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Equipamento do catálogo (33 páginas)
              </label>
              <select
                value={equipmentSlug}
                onChange={(e) => setEquipmentSlug(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Nenhum específico</option>
                {equipments.map((eq) => (
                  <option key={eq.slug} value={eq.slug}>
                    {eq.name} ({eq.categoryLabel.replace('Equipamentos ', '')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ImagePickerField
            label="Fotografia do serviço realizado *"
            value={imageUrl}
            onChange={setImageUrl}
            getIdToken={() => user.getIdToken()}
            galleryOptions={[]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Problema identificado *
              </label>
              <textarea
                rows={2}
                required
                maxLength={1000}
                value={problemIdentified}
                onChange={(e) => setProblemIdentified(e.target.value)}
                placeholder="Descreva a avaria encontrada no equipamento."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Intervenção executada *
              </label>
              <textarea
                rows={2}
                required
                maxLength={1500}
                value={interventionExecuted}
                onChange={(e) => setInterventionExecuted(e.target.value)}
                placeholder="O que foi reparado, substituído ou calibrado."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nota Antes (opcional)
              </label>
              <input
                type="text"
                maxLength={400}
                value={beforeNote}
                onChange={(e) => setBeforeNote(e.target.value)}
                placeholder="Ex: Sem imagem"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nota Depois (opcional)
              </label>
              <input
                type="text"
                maxLength={400}
                value={afterNote}
                onChange={(e) => setAfterNote(e.target.value)}
                placeholder="Ex: Testado 24h"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resultado técnico *
              </label>
              <input
                type="text"
                required
                maxLength={600}
                value={resultSummary}
                onChange={(e) => setResultSummary(e.target.value)}
                placeholder="Ex: Funcionamento normal reposto"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <InlineActionBanner
            status={inlineMap['inline-photo']}
            onDismiss={() => clearInline('inline-photo')}
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ActionSaveButton
              status={getButtonStatus('inline-photo')}
              idleLabel="Publicar foto realizada"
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
