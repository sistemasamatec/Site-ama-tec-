import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { SmartLink } from '../../components/SmartLink';
import { CareersSubnav } from '../../components/careers/CareersSubnav';
import { OPPORTUNITY_TYPE_LABELS } from '../../data/careers';
import type { CandidateApplicationStatus, PublicCandidateStatusView } from '../../types/erp';

const PROGRESS_STAGES: CandidateApplicationStatus[] = [
  'Candidatura recebida',
  'Em triagem',
  'Avaliação técnica',
  'Entrevista agendada',
  'Selecionado',
];

export function CareersTrackPage() {
  const [searchParams] = useSearchParams();

  const [applicationCode, setApplicationCode] = useState(
    () => (searchParams.get('codigo') || '').trim().toUpperCase()
  );
  const [contact, setContact] = useState('');
  const [otp, setOtp] = useState('');

  const [challengeState, setChallengeState] = useState<{
    maskedDestination: string;
    expiresMinutes: number;
    deliveryMode: string;
    verificationCodePreview?: string;
  } | null>(null);
  const [tracking, setTracking] = useState<PublicCandidateStatusView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/careers/track/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationCode: applicationCode.trim().toUpperCase(),
          contact: contact.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        maskedDestination?: string;
        expiresMinutes?: number;
        deliveryMode?: string;
        verificationCodePreview?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Não foi possível validar o código de candidatura.');
        return;
      }
      setChallengeState({
        maskedDestination: json.maskedDestination || '',
        expiresMinutes: json.expiresMinutes || 10,
        deliveryMode: json.deliveryMode || 'portal_verification',
        verificationCodePreview: json.verificationCodePreview,
      });
    } catch {
      setError('Falha de ligação ao servidor de acompanhamento.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/careers/track/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationCode: applicationCode.trim().toUpperCase(),
          otp: otp.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        tracking?: PublicCandidateStatusView;
      };
      if (!res.ok || !json.tracking) {
        setError(json.error || 'Código de verificação inválido ou expirado.');
        return;
      }
      setTracking(json.tracking);
    } catch {
      setError('Falha de ligação ao servidor.');
    } finally {
      setLoading(false);
    }
  };

  const activeStageIndex = tracking
    ? PROGRESS_STAGES.indexOf(tracking.status)
    : -1;

  return (
    <>
      <SEOHead
        title="Acompanhar Candidatura | Ama Tec Carreiras"
        description="Consulte com segurança o estado da sua candidatura na Ama Tec usando o código único e verificação OTP."
        path="/carreiras/acompanhar"
        noindex={true}
      />

      <CareersSubnav />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-2">
          <p className="text-xs font-semibold text-[#F2B84B] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Consulta Privada Protegida por Código OTP</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Acompanhar Processo Selectivo
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Introduza o código único da sua candidatura (ex.: AT-CAND-2026-XXXXXX) e o email ou telefone registado para verificar o estado actualizado no Ama Tec 365.
          </p>
        </div>
      </section>

      <section className="max-w-[920px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!tracking ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            {!challengeState ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A]">1. Identificação do Candidato</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Código da Candidatura *
                    </label>
                    <input
                      type="text"
                      required
                      value={applicationCode}
                      onChange={(e) => setApplicationCode(e.target.value.toUpperCase())}
                      placeholder="AT-CAND-2026-XXXXXX"
                      className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email ou Telefone Registado *
                    </label>
                    <input
                      type="text"
                      required
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="nome@exemplo.com ou +244..."
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  <span>Solicitar código de verificação (OTP)</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A]">2. Verificação em Duas Etapas</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Verificação associada ao contacto{' '}
                  <strong className="font-mono">{challengeState.maskedDestination}</strong> (válido por{' '}
                  {challengeState.expiresMinutes} minutos).
                </p>

                {challengeState.verificationCodePreview && (
                  <div className="p-4 rounded-xl bg-[#F5F8FB] border border-[#123E68]/25 text-xs space-y-1">
                    <p className="font-bold text-[#0B1F3A]">
                      Código temporário de verificação do portal:
                    </p>
                    <p className="text-lg font-mono font-bold text-[#123E68] tracking-widest tabular-nums">
                      {challengeState.verificationCodePreview}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Introduza este código abaixo para desbloquear a leitura do estado da candidatura.
                    </p>
                  </div>
                )}

                <div className="max-w-xs">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Código OTP (6 dígitos) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full px-3 py-2.5 text-base font-mono tracking-widest rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] disabled:opacity-60 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Validar e consultar estado</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChallengeState(null);
                      setOtp('');
                      setError(null);
                    }}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Alterar dados
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono font-bold text-[#123E68] tabular-nums">
                    {tracking.applicationCode} · {OPPORTUNITY_TYPE_LABELS[tracking.applicationKind]}
                  </p>
                  <h2 className="text-xl font-bold text-[#0B1F3A]">{tracking.jobTitle}</h2>
                  <p className="text-xs text-slate-500">Área: {tracking.interestArea}</p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-slate-500">Estado Actual</p>
                  <p className="text-sm font-bold text-[#0B1F3A] mt-0.5">{tracking.status}</p>
                </div>
              </div>

              {/* Linha temporal de progresso */}
              {activeStageIndex >= 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  {PROGRESS_STAGES.map((stageName, idx) => {
                    const completed = idx <= activeStageIndex;
                    return (
                      <div
                        key={stageName}
                        className={`p-3 rounded-xl border text-xs ${
                          completed
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-[#F5F8FB] text-slate-500 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-semibold">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              completed ? 'text-[#F2B84B]' : 'text-slate-300'
                            }`}
                          />
                          <span>{stageName}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 text-xs text-[#0B1F3A]">
                  Situação final registada: <strong>{tracking.status}</strong>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100">
                <div>
                  <p className="text-slate-500">Data de Submissão</p>
                  <p className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {new Date(tracking.submittedAtIso).toLocaleString('pt-AO')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Última Actualização</p>
                  <p className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {new Date(tracking.updatedAtIso).toLocaleString('pt-AO')}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-1">
                <p className="text-xs font-bold text-[#0B1F3A]">Próximo Passo Previsto</p>
                <p className="text-xs text-slate-700 leading-relaxed">{tracking.nextStepNote}</p>
              </div>

              {tracking.candidateMessages && tracking.candidateMessages.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    Comunicações dos Recursos Humanos
                  </h3>
                  <div className="space-y-2">
                    {tracking.candidateMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="border border-slate-200 rounded-xl p-3.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-slate-500">
                          <span className="font-semibold text-[#123E68]">{msg.authorLabel}</span>
                          <span className="font-mono tabular-nums">
                            {new Date(msg.createdAtIso).toLocaleString('pt-AO')}
                          </span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">{msg.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setTracking(null);
                    setChallengeState(null);
                    setOtp('');
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                >
                  Consultar outra candidatura
                </button>
                <SmartLink
                  to="/carreiras/vagas"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68] hover:text-[#0B1F3A]"
                >
                  <span>Explorar outras oportunidades</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </SmartLink>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
