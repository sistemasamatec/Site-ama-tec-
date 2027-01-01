import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Upload,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { ANGOLA_PROVINCES, LUANDA_MUNICIPALITIES } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { ActionSaveButton } from '../components/ActionFeedback';
import { safeExternalHref } from '../lib/mediaHelpers';
import type { ClientType, PreferredPeriod, ServiceMode } from '../types/erp';

const DEFAULT_ERP_PORTAL_URL = 'https://sistema-ama-tec.vercel.app/portal-cliente';

function generateIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '')
    : `idem_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function SchedulingPage() {
  const [searchParams] = useSearchParams();
  const equipParam = searchParams.get('equipamento') || '';
  const serviceParam = searchParams.get('servico') || '';

  const { settings, services, equipments } = useAppContext();
  const preselectedEquip = equipments.find((e) => e.slug === equipParam);
  const preselectedService = services.find((s) => s.slug === serviceParam);
  const { showToast } = useToast();
  const portalUrl =
    safeExternalHref((import.meta.env.VITE_ERP_PORTAL_URL || '').trim()) ||
    DEFAULT_ERP_PORTAL_URL;

  const [formLoadedAt] = useState(() => Date.now());
  const [idempotencyKey, setIdempotencyKey] = useState(generateIdempotencyKey);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [clientType, setClientType] = useState<ClientType>('particular');
  const [companyName, setCompanyName] = useState('');
  const [equipmentSlug, setEquipmentSlug] = useState(preselectedEquip?.slug || '');
  const [customEquipmentName, setCustomEquipmentName] = useState('');
  const [equipmentCategory, setEquipmentCategory] = useState(
    preselectedEquip?.categoryLabel || ''
  );
  const [requestedService, setRequestedService] = useState(
    preselectedService?.title || 'Diagnóstico técnico'
  );
  const [preferredContact, setPreferredContact] = useState<'WhatsApp' | 'Telefone' | 'Email'>('WhatsApp');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [uploadingAttachments, setUploadingAttachments] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [serviceMode, setServiceMode] = useState<ServiceMode>('domicilio');
  const [province, setProvince] = useState('Luanda');
  const [municipality, setMunicipality] = useState('Luanda');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [preferredPeriod, setPreferredPeriod] = useState<PreferredPeriod>('manha');
  const [notes, setNotes] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isServerUnavailable, setIsServerUnavailable] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    requestCode: string;
    status: string;
    equipmentName: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedEquip) {
      setEquipmentSlug(preselectedEquip.slug);
      setEquipmentCategory(preselectedEquip.categoryLabel);
    }
  }, [preselectedEquip]);

  useEffect(() => {
    if (preselectedService) {
      setRequestedService(preselectedService.title);
    }
  }, [preselectedService]);

  const selectedEquipmentObj = useMemo(
    () => equipments.find((e) => e.slug === equipmentSlug),
    [equipments, equipmentSlug]
  );

  const whatsappDirectHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, gostaria de agendar assistência técnica para o meu equipamento.'
  )}`;

  const handleEquipmentSelect = (slugVal: string) => {
    setEquipmentSlug(slugVal);
    const found = equipments.find((e) => e.slug === slugVal);
    if (found) {
      setEquipmentCategory(found.categoryLabel);
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler fotografia.'));
      reader.readAsDataURL(file);
    });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    e.target.value = '';
    if (files.length === 0) return;

    setAttachmentError(null);
    setUploadingAttachments(true);
    try {
      const nextNames: string[] = [];
      const nextUrls: string[] = [];
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`O ficheiro "${file.name}" excede 5 MB.`);
        }
        const dataBase64 = await readFileAsDataUrl(file);
        const res = await fetch('/api/erp/upload-attachment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: file.name,
            mimeType: file.type,
            dataBase64,
          }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Falha ao enviar "${file.name}".`);
        }
        nextNames.push(`${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
        nextUrls.push(data.url);
      }
      setAttachmentNames((prev) => [...prev, ...nextNames].slice(0, 5));
      setAttachmentUrls((prev) => [...prev, ...nextUrls].slice(0, 5));
    } catch (err) {
      setAttachmentError(
        err instanceof Error ? err.message : 'Não foi possível carregar as fotografias.'
      );
    } finally {
      setUploadingAttachments(false);
    }
  };

  const removeAttachment = (idx: number) => {
    setAttachmentNames((prev) => prev.filter((_, i) => i !== idx));
    setAttachmentUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsServerUnavailable(false);

    const resolvedEquipmentName =
      selectedEquipmentObj?.name || customEquipmentName.trim();

    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      const msg = 'Preencha o nome completo, telefone e endereço de email.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Campos em falta', description: msg });
      return;
    }
    if (!resolvedEquipmentName) {
      const msg = 'Seleccione um equipamento do catálogo ou indique o nome do equipamento.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Equipamento em falta', description: msg });
      return;
    }
    if (clientType === 'empresa' && !companyName.trim()) {
      const msg = 'Indique o nome da empresa para atendimento empresarial.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Empresa em falta', description: msg });
      return;
    }
    if (problemDescription.trim().length < 5) {
      const msg = 'Descreva a avaria ou o serviço pretendido com pelo menos 5 caracteres.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Descrição insuficiente', description: msg });
      return;
    }
    if (!consentAccepted) {
      const msg = 'É necessário aceitar a Política de Privacidade para registar o pedido.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Consentimento obrigatório', description: msg });
      return;
    }

    setSubmitting(true);
    try {
      const apiRes = await fetch('/api/erp/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          source: 'WEBSITE',
          fullName: fullName.trim(),
          phone: phone.trim(),
          whatsapp: (whatsapp || phone).trim(),
          email: email.trim(),
          clientType,
          companyName: companyName.trim(),
          equipmentSlug: selectedEquipmentObj?.slug || 'outro-equipamento',
          equipmentName: resolvedEquipmentName,
          equipmentCategory: equipmentCategory || 'Equipamento Electrónico',
          brand: brand.trim(),
          model: model.trim(),
          serialNumber: serialNumber.trim(),
          problemDescription: `[Serviço: ${requestedService}] ${problemDescription.trim()}`.slice(0, 2000),
          attachmentNames,
          attachmentUrls,
          serviceMode,
          province,
          municipality,
          neighborhood: neighborhood.trim(),
          address: address.trim(),
          preferredDate,
          preferredPeriod,
          notes: [`Contacto preferido: ${preferredContact}`, notes.trim()].filter(Boolean).join(' | ').slice(0, 1000),
          consentAccepted: true,
          honeypot,
          formLoadedAt,
          turnstileToken,
        }),
      });

      const apiData = await apiRes.json();
      if (!apiRes.ok) {
        if (apiRes.status === 503) {
          setIsServerUnavailable(true);
        }
        throw new Error(apiData.error || 'Falha na validação do pedido.');
      }

      setSubmittedResult({
        requestCode: apiData.requestCode,
        status: apiData.status || 'Pendente de confirmação',
        equipmentName: resolvedEquipmentName,
      });
      showToast({
        variant: 'success',
        title: 'Agendamento registado no ERP',
        description: `Código do pedido: ${apiData.requestCode}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ocorreu um erro ao enviar o agendamento.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Erro ao registar agendamento', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForNewBooking = () => {
    setSubmittedResult(null);
    setIdempotencyKey(generateIdempotencyKey());
    setTurnstileToken('');
    setErrorMsg(null);
    setIsServerUnavailable(false);
  };

  if (submittedResult) {
    const whatsappConfirmHref = `https://wa.me/${settings.whatsappNumber.replace(
      /[^0-9]/g,
      ''
    )}?text=${encodeURIComponent(
      `Olá Ama Tec, acabei de submeter o pedido ${submittedResult.requestCode} para ${submittedResult.equipmentName}.`
    )}`;

    return (
      <>
        <SEOHead
          title="Pedido Registado no ERP | Ama Tec"
          description="O seu pedido de assistência técnica foi registado no Ama Tec 365 (ERP)."
          path="/agendamento"
        />
        <div className="max-w-[760px] mx-auto px-4 py-16">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="w-8 h-8 text-[#16A34A] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#16A34A]">
                  Registo integrado ao Ama Tec 365 (ERP)
                </p>
                <h1 className="text-2xl font-bold text-[#0B1F3A] mt-1">
                  Pedido de assistência recebido com sucesso
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F5F8FB] border border-slate-200 rounded-xl p-4">
              <div>
                <p className="text-xs text-slate-500">Código único</p>
                <p className="text-base font-mono font-bold text-[#0B1F3A] tabular-nums mt-0.5">
                  {submittedResult.requestCode}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Equipamento</p>
                <p className="text-sm font-semibold text-[#0B1F3A] mt-0.5">
                  {submittedResult.equipmentName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Estado inicial</p>
                <p className="text-sm font-semibold text-[#123E68] mt-0.5">
                  {submittedResult.status}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              A equipa da Ama Tec irá analisar os dados recebidos no sistema Ama Tec 365, confirmar a data pretendida ou propor outro horário e, após avaliação, emitir o orçamento e Ordem de Serviço.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68]"
              >
                <span>Acompanhar no Portal Ama Tec 365</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <a
                href={whatsappConfirmHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar código por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={resetForNewBooking}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Novo agendamento
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title="Agendamento Online Integrado ao ERP | Ama Tec Luanda"
        description="Solicite reparação, manutenção ou instalação com agendamento online integrado directamente ao Ama Tec 365 (ERP) em Luanda."
        path="/agendamento"
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Integração Directa ao Ama Tec 365 · Origem: WEBSITE
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Agendamento de assistência técnica
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Preencha os dados do cliente e do equipamento. O pedido é encaminhado directamente para o nosso ERP oficial Ama Tec 365 com código único de acompanhamento.
          </p>
          <p className="text-xs font-semibold text-white/90 mt-3">
            Política comercial: <span className="text-[#F2B84B]">não cobramos deslocação</span> em Luanda · Orçamento apresentado antes da execução.
          </p>
        </div>
      </section>

      <section className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10">
        <div className="mb-6 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0B1F3A]">
              Já registou um pedido anteriormente?
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Acompanhe o estado, Ordens de Serviço e orçamentos directamente no Portal do Cliente Ama Tec 365.
            </p>
          </div>
          <a
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#123E68] text-white text-xs font-semibold hover:bg-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            <span>Abrir Portal Ama Tec 365</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8"
        >
          {/* Honeypot anti-spam */}
          <input
            type="text"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {errorMsg && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {isServerUnavailable && (
                <a
                  href={whatsappDirectHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Agendar imediatamente pelo WhatsApp</span>
                </a>
              )}
            </div>
          )}

          {/* 1. Dados do Cliente */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A] border-b border-slate-100 pb-2">
              01. Identificação do cliente
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tipo de cliente *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setClientType('particular')}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      clientType === 'particular'
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Particular
                  </button>
                  <button
                    type="button"
                    onClick={() => setClientType('empresa')}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      clientType === 'empresa'
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Empresa / Instituição
                  </button>
                </div>
              </div>

              {clientType === 'empresa' && (
                <div>
                  <label htmlFor="companyName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nome da empresa *
                  </label>
                  <input
                    id="companyName"
                    type="text"
                    required
                    maxLength={150}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex: Hotel / Restaurante / Empresa Lda"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nome completo *
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome e apelido"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email *
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  maxLength={200}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cliente@exemplo.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Telefone *
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  maxLength={32}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+244 9XX XXX XXX"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label htmlFor="whatsapp" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  WhatsApp
                </label>
                <input
                  id="whatsapp"
                  type="tel"
                  maxLength={32}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Igual ao telefone se aplicável"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Método de contacto preferido
              </span>
              <div className="grid grid-cols-3 gap-2 max-w-md">
                {(['WhatsApp', 'Telefone', 'Email'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPreferredContact(method)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      preferredContact === method
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-[#123E68]'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Equipamento e Avaria */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A] border-b border-slate-100 pb-2">
              02. Equipamento e descrição da avaria
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="requestedService" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Serviço pretendido *
                </label>
                <select
                  id="requestedService"
                  value={requestedService}
                  onChange={(e) => setRequestedService(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  <option value="Diagnóstico técnico">Diagnóstico técnico</option>
                  <option value="Reparação">Reparação</option>
                  <option value="Manutenção preventiva">Manutenção preventiva</option>
                  <option value="Manutenção correctiva">Manutenção correctiva</option>
                  <option value="Instalação">Instalação</option>
                  <optgroup label="Serviços especializados">
                    {services.map((svc) => (
                      <option key={svc.slug} value={svc.title}>
                        {svc.title}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label htmlFor="equipmentSlug" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Equipamento (Catálogo) *
                </label>
                <select
                  id="equipmentSlug"
                  value={equipmentSlug}
                  onChange={(e) => handleEquipmentSelect(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  <option value="">Seleccionar equipamento...</option>
                  {equipments.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name} — {item.categoryLabel}
                    </option>
                  ))}
                  <option value="outro-equipamento">Outro equipamento não listado</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="equipmentCategory" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Categoria do equipamento
              </label>
              <input
                id="equipmentCategory"
                type="text"
                maxLength={100}
                value={equipmentCategory}
                onChange={(e) => setEquipmentCategory(e.target.value)}
                placeholder="Ex: Assistência doméstica / comercial / industrial"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            {equipmentSlug === 'outro-equipamento' && (
              <div>
                <label htmlFor="customEquipmentName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nome do equipamento *
                </label>
                <input
                  id="customEquipmentName"
                  type="text"
                  required
                  maxLength={140}
                  value={customEquipmentName}
                  onChange={(e) => setCustomEquipmentName(e.target.value)}
                  placeholder="Indique o tipo de equipamento"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="brand" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Marca
                </label>
                <input
                  id="brand"
                  type="text"
                  maxLength={80}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Ex: LG, Samsung, Bosch..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label htmlFor="model" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Modelo
                </label>
                <input
                  id="model"
                  type="text"
                  maxLength={80}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Referência da etiqueta"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label htmlFor="serialNumber" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Número de série (opcional)
                </label>
                <input
                  id="serialNumber"
                  type="text"
                  maxLength={80}
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="Opcional"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="problemDescription" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Descrição da avaria *
              </label>
              <textarea
                id="problemDescription"
                required
                rows={4}
                maxLength={2000}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Descreva os sintomas, códigos de erro no visor ou quando ocorreu a falha..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fotografias da avaria ou etiqueta (opcional, JPG/PNG/WEBP, máx. 5 imagens de 5 MB)
              </label>
              <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-[#F5F8FB] cursor-pointer hover:border-[#123E68]">
                {uploadingAttachments ? (
                  <Loader2 className="w-4 h-4 text-[#123E68] animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 text-[#123E68]" />
                )}
                <span className="text-xs text-slate-600">
                  {uploadingAttachments
                    ? 'A enviar fotografias para o servidor...'
                    : attachmentUrls.length > 0
                      ? `${attachmentUrls.length} fotografia(s) carregada(s) — clique para adicionar mais`
                      : 'Anexar fotografias reais do equipamento ou da etiqueta'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploadingAttachments || attachmentUrls.length >= 5}
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
              </label>
              {attachmentError && (
                <p className="text-xs text-red-700 mt-1.5">{attachmentError}</p>
              )}
              {attachmentUrls.length > 0 && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {attachmentUrls.map((url, idx) => (
                    <div
                      key={url}
                      className="relative rounded-lg overflow-hidden border border-slate-200 bg-white"
                    >
                      <img
                        src={url}
                        alt={attachmentNames[idx] || `Foto ${idx + 1}`}
                        className="w-full h-20 object-cover"
                      />
                      <div className="p-1 flex items-center justify-between gap-1 text-[10px] text-slate-600">
                        <span className="truncate">{attachmentNames[idx] || `Foto ${idx + 1}`}</span>
                        <button
                          type="button"
                          onClick={() => removeAttachment(idx)}
                          className="text-red-700 font-bold hover:underline shrink-0 px-1"
                          aria-label={`Remover foto ${idx + 1}`}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 3. Localização e Agenda */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A] border-b border-slate-100 pb-2">
              03. Modalidade, localização e data pretendida
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'domicilio' as const, label: 'Atendimento ao domicílio' },
                { id: 'oficina' as const, label: 'Entrega na oficina (Golf 2)' },
                { id: 'empresa' as const, label: 'Visita às instalações da empresa' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setServiceMode(m.id)}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border text-center transition-colors ${
                    serviceMode === m.id
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="province" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Província
                </label>
                <select
                  id="province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  {ANGOLA_PROVINCES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="municipality" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Município
                </label>
                {province === 'Luanda' ? (
                  <select
                    id="municipality"
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                  >
                    {LUANDA_MUNICIPALITIES.map((mun) => (
                      <option key={mun} value={mun}>{mun}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="municipality"
                    type="text"
                    maxLength={80}
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder="Município"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                  />
                )}
              </div>
              <div>
                <label htmlFor="neighborhood" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bairro
                </label>
                <input
                  id="neighborhood"
                  type="text"
                  maxLength={100}
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Golf 2, Maianga, Kilamba"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="address" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Endereço / Ponto de referência
              </label>
              <input
                id="address"
                type="text"
                maxLength={300}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Rua, condomínio ou referência próxima"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="preferredDate" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Data pretendida *
                </label>
                <input
                  id="preferredDate"
                  type="date"
                  min={todayIso}
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="preferredPeriod" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Período pretendido *
                </label>
                <select
                  id="preferredPeriod"
                  value={preferredPeriod}
                  onChange={(e) => setPreferredPeriod(e.target.value as PreferredPeriod)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  <option value="manha">Manhã (08h00 – 12h30)</option>
                  <option value="tarde">Tarde (13h30 – 17h30)</option>
                  <option value="flexivel">Horário flexível</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Observações adicionais
              </label>
              <textarea
                id="notes"
                rows={2}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Informações úteis de acesso, horário alternativo, etc."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </div>

          <div className="pt-2 space-y-4 border-t border-slate-200">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#0B1F3A]"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                Autorizo o tratamento dos meus dados pessoais pela Ama Tec exclusivamente para gestão do pedido de assistência técnica e contacto operacional, nos termos da{' '}
                <Link to="/politica-de-privacidade" className="text-[#123E68] underline">
                  Política de Privacidade
                </Link>
                .
              </span>
            </label>

            <TurnstileWidget onToken={setTurnstileToken} />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#123E68]" />
                Envio protegido e idempotente para o Ama Tec 365 (ERP)
              </p>
              <ActionSaveButton
                status={submitting ? 'saving' : errorMsg ? 'error' : 'idle'}
                idleLabel="Enviar pedido de agendamento"
                savingLabel="A registar no ERP..."
                errorLabel="Tentar enviar novamente"
                className="px-6 py-3.5 text-sm"
              />
            </div>
          </div>
        </form>
      </section>
    </>
  );
}
