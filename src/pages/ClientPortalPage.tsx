import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { LogIn, LogOut, CheckCircle2, FileText, UserCheck, Search } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import {
  GuestTrackResultSkeleton,
  PortalDashboardSkeleton,
  ProfileFormSkeleton,
  RequestCardsSkeleton,
  WorkOrderCardsSkeleton,
} from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { db, signInWithGoogle, signOutUser } from '../lib/firebase';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import {
  cancelClientRequestPortal,
  respondClientQuote,
  subscribeClientRequests,
  subscribeClientWorkOrders,
  updateClientRequestPortal,
  upsertClientProfile,
} from '../lib/erpService';
import type { ClientProfile, PreferredPeriod, ServiceRequestRecord, WorkOrderRecord } from '../types/erp';

export function ClientPortalPage() {
  const { user, authReady, settings } = useAppContext();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'requests' | 'orders' | 'profile'>('requests');
  const [requests, setRequests] = useState<ServiceRequestRecord[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([]);
  const [requestsLoaded, setRequestsLoaded] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editPeriod, setEditPeriod] = useState<PreferredPeriod>('manha');
  const [editNotes, setEditNotes] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [portalFeedback, setPortalFeedback] = useState<string | null>(null);

  // Guest tracking by Code + Phone
  const [guestCode, setGuestCode] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const [guestResult, setGuestResult] = useState<{
    requestCode: string;
    equipmentName: string;
    serviceMode: string;
    preferredDate: string;
    preferredPeriod: string;
    proposedDate?: string;
    status: string;
    assignedTechnician?: string;
    linkedWorkOrderCode?: string;
    quoteStatus?: string;
    quoteAmountAoa?: number;
    updatedAtIso: string;
  } | null>(null);

  useEffect(() => {
    if (!authReady || !user) return;
    const reqCacheKey = `client_requests_${user.uid}`;
    const osCacheKey = `client_orders_${user.uid}`;
    const cachedReqs = readSwrCache<ServiceRequestRecord[]>(reqCacheKey);
    const cachedOrders = readSwrCache<WorkOrderRecord[]>(osCacheKey);

    if (cachedReqs) {
      setRequests(cachedReqs);
      setRequestsLoaded(true);
    } else {
      setRequestsLoaded(false);
    }

    if (cachedOrders) {
      setWorkOrders(cachedOrders);
      setOrdersLoaded(true);
    } else {
      setOrdersLoaded(false);
    }

    setProfileLoaded(false);

    const unsubReq = subscribeClientRequests(user.uid, (items) => {
      setRequests(items);
      writeSwrCache(reqCacheKey, items);
      setRequestsLoaded(true);
    });
    const unsubOs = subscribeClientWorkOrders(user.uid, (items) => {
      setWorkOrders(items);
      writeSwrCache(osCacheKey, items);
      setOrdersLoaded(true);
    });

    void (async () => {
      try {
        const snap = await getDoc(doc(db, 'clients', user.uid));
        if (snap.exists()) {
          const data = snap.data() as ClientProfile;
          setProfile(data);
          setFullName(data.fullName || '');
          setPhone(data.phone || '');
          setWhatsapp(data.whatsapp || '');
          setCompanyName(data.companyName || '');
          setMunicipality(data.municipality || '');
          setNeighborhood(data.neighborhood || '');
          setAddress(data.address || '');
        } else {
          setFullName(user.displayName || '');
        }
      } finally {
        setProfileLoaded(true);
      }
    })();

    return () => {
      unsubReq();
      unsubOs();
    };
  }, [authReady, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      await upsertClientProfile(
        user.uid,
        {
          fullName: fullName.trim() || user.displayName || 'Cliente Ama Tec',
          phone: phone.trim() || '+244 000 000 000',
          whatsapp: whatsapp.trim(),
          email: user.email || '',
          clientType: profile?.clientType || 'particular',
          companyName: companyName.trim(),
          province: profile?.province || 'Luanda',
          municipality: municipality.trim(),
          neighborhood: neighborhood.trim(),
          address: address.trim(),
          consentAccepted: true,
        },
        !profile
      );
      setProfileFeedback('Informações de contacto actualizadas com sucesso.');
    } catch {
      setProfileFeedback('Não foi possível actualizar o perfil. Verifique os campos.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuoteDecision = (orderId: string, decision: 'Aprovado' | 'Recusado') => {
    const prevOrders = workOrders;
    setWorkOrders((curr) =>
      curr.map((o) => (o.id === orderId ? { ...o, quoteStatus: decision } : o))
    );
    setPortalFeedback(`Orçamento marcado como "${decision}".`);
    showToast({
      title: `Orçamento ${decision.toLowerCase()}`,
      description: 'Pode anular nos próximos segundos se clicou por engano.',
      undoLabel: 'Anular',
      onUndo: () => {
        setWorkOrders(prevOrders);
        setPortalFeedback(null);
      },
      onCommit: async () => {
        try {
          await respondClientQuote(orderId, decision);
        } catch {
          setWorkOrders(prevOrders);
          showToast({
            variant: 'error',
            title: 'Erro ao registar decisão do orçamento',
          });
        }
      },
    });
  };

  const openReschedule = (req: ServiceRequestRecord) => {
    setEditingReqId(req.id || null);
    setEditDate(req.preferredDate);
    setEditPeriod(req.preferredPeriod);
    setEditNotes(req.notes || '');
    setConfirmCancelId(null);
  };

  const saveReschedule = async (requestId: string) => {
    const prevReq = requests.find((r) => r.id === requestId);
    const nextPatch = {
      preferredDate: editDate,
      preferredPeriod: editPeriod,
      notes: editNotes,
    };
    setRequests((curr) =>
      curr.map((r) => (r.id === requestId ? { ...r, ...nextPatch } : r))
    );
    setEditingReqId(null);
    setPortalFeedback('Preferência de data e observações actualizadas no ERP.');
    try {
      await updateClientRequestPortal(requestId, nextPatch);
      if (prevReq) {
        showToast({
          title: 'Preferências do pedido actualizadas',
          undoLabel: 'Anular',
          onUndo: async () => {
            setRequests((curr) =>
              curr.map((r) => (r.id === requestId ? prevReq : r))
            );
            await updateClientRequestPortal(requestId, {
              preferredDate: prevReq.preferredDate,
              preferredPeriod: prevReq.preferredPeriod,
              notes: prevReq.notes || '',
            });
          },
        });
      }
    } catch {
      if (prevReq) {
        setRequests((curr) => curr.map((r) => (r.id === requestId ? prevReq : r)));
      }
      showToast({
        variant: 'error',
        title: 'Não foi possível guardar a nova preferência',
      });
    }
  };

  const handleCancelRequest = (requestId: string) => {
    const prevRequests = requests;
    setRequests((curr) =>
      curr.map((r) => (r.id === requestId ? { ...r, status: 'Cancelado' } : r))
    );
    setConfirmCancelId(null);
    setPortalFeedback('Pedido marcado para cancelamento no ERP.');
    showToast({
      title: 'Pedido cancelado',
      description: 'Toque em Anular para manter o agendamento activo.',
      undoLabel: 'Anular',
      onUndo: () => {
        setRequests(prevRequests);
        setPortalFeedback(null);
      },
      onCommit: async () => {
        try {
          await cancelClientRequestPortal(requestId, 'Cancelado pelo cliente no Portal do Cliente.');
        } catch {
          setRequests(prevRequests);
          showToast({
            variant: 'error',
            title: 'Erro ao cancelar o pedido no servidor',
          });
        }
      },
    });
  };

  if (!authReady) {
    return <PortalDashboardSkeleton />;
  }

  const handleGuestLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuestError(null);
    setGuestResult(null);
    setGuestLoading(true);
    try {
      const res = await fetch('/api/erp/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestCode: guestCode.trim(),
          phone: guestPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.tracking) {
        throw new Error(data.error || 'Não foi possível localizar o pedido.');
      }
      setGuestResult(data.tracking);
    } catch (err) {
      setGuestError(
        err instanceof Error ? err.message : 'Erro ao consultar o estado do pedido.'
      );
    } finally {
      setGuestLoading(false);
    }
  };

  if (!user) {
    return (
      <>
        <SEOHead
          title="Portal do Cliente | Ama Tec ERP"
          description="Aceda ao Portal do Cliente Ama Tec para acompanhar pedidos de assistência, agendamentos, Ordens de Serviço e orçamentos."
          path="/portal-cliente"
        />
        <div className="max-w-[960px] mx-auto px-4 py-14 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
            <UserCheck className="w-10 h-10 text-[#123E68] mx-auto" />
            <h1 className="text-2xl font-bold text-[#0B1F3A]">Portal do Cliente Ama Tec</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Com conta Google acompanha todo o histórico de pedidos, Ordens de Serviço e aprova orçamentos online em tempo real.
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0B1F3A] text-white text-sm font-bold hover:bg-[#123E68]"
            >
              <LogIn className="w-4 h-4" />
              Entrar com conta Google
            </button>
            <p className="text-xs text-slate-500">
              Ainda não registou um pedido?{' '}
              <Link to="/agendamento" className="text-[#123E68] underline">
                Agendar assistência
              </Link>
            </p>
            <div className="pt-3 border-t border-slate-100">
              <Link to="/admin" className="text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]">
                É administrador ou técnico da Ama Tec? Entrar no Login Admin
              </Link>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <Search className="w-5 h-5 text-[#123E68]" />
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                Consultar pedido sem login Google
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Agendou como visitante ou pelo Assistente IA? Introduza o código único do pedido e o número de telefone indicado no registo.
            </p>
            <form onSubmit={handleGuestLookup} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Código do pedido *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="one-time-code"
                  inputMode="text"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="Ex: AT-2026-A1B2C3"
                  value={guestCode}
                  onChange={(e) => setGuestCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 font-mono uppercase tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telefone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="Ex: +244 930 372 597"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={guestLoading}
                className="w-full py-2.5 rounded-lg bg-[#123E68] text-white text-sm font-bold hover:bg-[#0B1F3A] disabled:opacity-60"
              >
                {guestLoading ? 'A consultar...' : 'Ver estado do pedido'}
              </button>
            </form>

            {guestLoading && <GuestTrackResultSkeleton />}

            {guestError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {guestError}
              </p>
            )}

            {guestResult && (
              <div className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#0B1F3A]">
                    {guestResult.requestCode}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#0B1F3A] text-white font-semibold">
                    {guestResult.status}
                  </span>
                </div>
                <p className="font-bold text-sm text-[#0B1F3A]">{guestResult.equipmentName}</p>
                <p className="text-slate-600">
                  Data pretendida: {guestResult.preferredDate} ({guestResult.preferredPeriod}) · Modalidade: {guestResult.serviceMode}
                </p>
                {guestResult.proposedDate && (
                  <p className="text-amber-800 font-semibold">
                    Nova data proposta: {guestResult.proposedDate}
                  </p>
                )}
                {guestResult.assignedTechnician && (
                  <p className="text-[#123E68]">
                    Técnico atribuído: <strong>{guestResult.assignedTechnician}</strong>
                  </p>
                )}
                {guestResult.linkedWorkOrderCode && (
                  <p className="font-mono text-[#16A34A] font-semibold">
                    OS: {guestResult.linkedWorkOrderCode}
                  </p>
                )}
                {guestResult.quoteStatus && (
                  <p className="text-slate-700">
                    Orçamento: <strong>{guestResult.quoteStatus}</strong>
                    {guestResult.quoteAmountAoa && guestResult.quoteAmountAoa > 0
                      ? ` (${guestResult.quoteAmountAoa.toLocaleString('pt-AO')} AOA)`
                      : ''}
                  </p>
                )}
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Olá Ama Tec, gostaria de acompanhar o pedido ${guestResult.requestCode}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[#123E68] font-semibold underline pt-1"
                >
                  Falar com a equipa no WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title="Portal do Cliente | Ama Tec"
        description="Área reservada do cliente Ama Tec integrada ao ERP."
        path="/portal-cliente"
      />

      <section className="bg-[#0B1F3A] text-white py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#F2B84B]">Portal do Cliente · Sessão Isolada</p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              {profile?.fullName || user.displayName || user.email}
            </h1>
            <p className="text-xs text-slate-300 mt-1">{user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/agendamento"
              className="px-4 py-2 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e]"
            >
              Novo agendamento
            </Link>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/20 text-xs font-semibold text-white hover:bg-[#123E68]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
          {[
            { id: 'requests' as const, label: `Pedidos & Agendamentos (${requests.length})` },
            { id: 'orders' as const, label: `Ordens de Serviço (${workOrders.length})` },
            { id: 'profile' as const, label: 'Os meus contactos' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {portalFeedback && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{portalFeedback}</span>
          </div>
        )}

        {tab === 'requests' && (
          <div className="space-y-4">
            {!requestsLoaded ? (
              <RequestCardsSkeleton count={3} />
            ) : requests.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <p className="text-base font-bold text-[#0B1F3A]">
                  Sem pedidos vinculados à sua conta autenticada
                </p>
                <p className="text-sm text-slate-600">
                  Submeta um novo pedido autenticado para acompanhar confirmação, técnico e Ordem de Serviço em tempo real.
                </p>
                <Link
                  to="/agendamento"
                  className="inline-block px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold"
                >
                  Agendar assistência
                </Link>
              </div>
            ) : (
              requests.map((req) => {
                const canModify = req.status !== 'Concluído' && req.status !== 'Cancelado';
                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono text-slate-500 tabular-nums">
                          {req.requestCode} · Data pretendida: {req.preferredDate} ({req.preferredPeriod}) · Origem: {req.source}
                        </p>
                        <h2 className="text-lg font-bold text-[#0B1F3A]">
                          {req.equipmentName}
                          {req.brand ? ` — ${req.brand}` : ''}
                        </h2>
                        <p className="text-sm text-slate-600">{req.problemDescription}</p>
                        {req.notes && (
                          <p className="text-xs text-slate-500">Observações: {req.notes}</p>
                        )}
                        {req.proposedDate && (
                          <p className="text-xs font-semibold text-amber-800">
                            Nova data proposta pela Ama Tec: {req.proposedDate}
                          </p>
                        )}
                        {req.assignedTechnician && (
                          <p className="text-xs text-[#123E68]">
                            Técnico atribuído: <strong>{req.assignedTechnician}</strong>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col sm:items-end gap-2 shrink-0">
                        <span className="text-xs font-bold text-[#0B1F3A] bg-[#F5F8FB] border border-slate-200 px-3 py-1.5 rounded-lg">
                          Estado: {req.status}
                        </span>
                        {req.linkedWorkOrderCode && (
                          <span className="text-xs font-mono text-[#16A34A] font-semibold">
                            OS: {req.linkedWorkOrderCode}
                          </span>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {canModify && req.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => openReschedule(req)}
                                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 text-[#0B1F3A] hover:bg-slate-50"
                              >
                                Alterar data / notas
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(req.id!)}
                                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                Cancelar pedido
                              </button>
                            </>
                          )}
                        </div>
                        <a
                          href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                            `Olá Ama Tec, solicito acompanhamento do pedido ${req.requestCode}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#123E68] hover:underline"
                        >
                          Solicitar acompanhamento por WhatsApp
                        </a>
                      </div>
                    </div>

                    {editingReqId === req.id && req.id && (
                      <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Nova data pretendida
                          </label>
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Período
                          </label>
                          <select
                            value={editPeriod}
                            onChange={(e) => setEditPeriod(e.target.value as PreferredPeriod)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="manha">Manhã</option>
                            <option value="tarde">Tarde</option>
                            <option value="flexivel">Flexível</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Observações
                          </label>
                          <input
                            type="text"
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            placeholder="Nota adicional..."
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void saveReschedule(req.id!)}
                            className="px-3.5 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold"
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingReqId(null)}
                            className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-600"
                          >
                            Fechar
                          </button>
                        </div>
                      </div>
                    )}

                    {confirmCancelId === req.id && req.id && (
                      <div className="pt-3 border-t border-red-100 flex flex-wrap items-center justify-between gap-3 bg-red-50/70 p-3 rounded-xl">
                        <p className="text-xs text-red-900 font-semibold">
                          Confirma o cancelamento do pedido {req.requestCode}?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCancelRequest(req.id!)}
                            className="px-3.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                          >
                            Confirmar cancelamento
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
                          >
                            Manter pedido
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            {!ordersLoaded ? (
              <WorkOrderCardsSkeleton count={2} />
            ) : workOrders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-base font-bold text-[#0B1F3A]">
                  Nenhuma Ordem de Serviço disponível de momento
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  Assim que um pedido for confirmado e convertido em Ordem de Serviço no ERP, o diagnóstico e orçamento aparecerão aqui.
                </p>
              </div>
            ) : (
              workOrders.map((os) => (
                <div key={os.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-xs font-mono font-bold text-[#123E68] tabular-nums">
                        {os.osNumber}
                      </p>
                      <h2 className="text-lg font-bold text-[#0B1F3A]">{os.equipmentName}</h2>
                    </div>
                    <span className="text-xs font-semibold text-[#0B1F3A] bg-[#F5F8FB] border border-slate-200 px-3 py-1.5 rounded-lg w-fit">
                      Estado: {os.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Diagnóstico técnico</p>
                      <p className="text-slate-700 mt-0.5">{os.diagnosis || 'Em avaliação técnica'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Orçamento</p>
                      <p className="font-mono font-bold text-[#0B1F3A] tabular-nums mt-0.5">
                        {os.quoteAmountAoa && os.quoteAmountAoa > 0
                          ? `${os.quoteAmountAoa.toLocaleString('pt-AO')} AOA (${os.quoteStatus})`
                          : os.quoteStatus}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Documentos & Notas</p>
                      <p className="text-slate-700 mt-0.5">{os.documentNotes || 'Sem anexos adicionais'}</p>
                    </div>
                  </div>

                  {os.id && os.quoteStatus === 'Disponibilizado' && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-600">
                        Autoriza a execução da reparação pelo valor orçamentado?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleQuoteDecision(os.id!, 'Aprovado')}
                          className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
                        >
                          Aprovar orçamento
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuoteDecision(os.id!, 'Recusado')}
                          className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                        >
                          Recusar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && !profileLoaded && <ProfileFormSkeleton />}

        {tab === 'profile' && profileLoaded && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 max-w-2xl space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0B1F3A]">Actualizar informações de contacto</h2>
            {profileFeedback && (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {profileFeedback}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp</label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Empresa (se aplicável)</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Município</label>
                <input
                  type="text"
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bairro</label>
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Endereço</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68]"
            >
              {savingProfile ? 'A guardar...' : 'Guardar alterações'}
            </button>
          </form>
        )}
      </section>
    </>
  );
}
