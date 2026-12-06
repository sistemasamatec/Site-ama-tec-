import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  ExternalLink,
  Navigation,
  MessageSquare,
  Map as MapIcon,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { LocationMap } from '../components/LocationMap';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { ActionSaveButton } from '../components/ActionFeedback';
import {
  buildGoogleMapsDirectionsUrl,
  parseGoogleMapsUrl,
  safeExternalHref,
  safeGoogleMapsHref,
} from '../lib/mediaHelpers';

export function ContactPage() {
  const { settings, trackEvent } = useAppContext();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab =
    searchParams.get('aba') === 'mapa' ||
    searchParams.get('aba') === 'google-maps' ||
    searchParams.get('tab') === 'maps'
      ? 'maps'
      : 'contact';

  const [activeTab, setActiveTab] = useState<'contact' | 'maps'>(initialTab);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [sending, setSending] = useState(false);
  const [protocol, setProtocol] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formLoadedAt] = useState(() => Date.now());
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '')
      : `c_${Date.now()}_${Math.random().toString(36).slice(2)}`
  );

  useEffect(() => {
    const qTab = searchParams.get('aba') || searchParams.get('tab');
    if (qTab === 'mapa' || qTab === 'google-maps' || qTab === 'maps') {
      setActiveTab('maps');
    } else if (qTab === 'contactos') {
      setActiveTab('contact');
    }
  }, [searchParams]);

  const switchTab = (next: 'contact' | 'maps') => {
    setActiveTab(next);
    if (next === 'maps') {
      searchParams.set('aba', 'mapa');
      searchParams.delete('tab');
    } else {
      searchParams.delete('aba');
      searchParams.delete('tab');
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          contact,
          subject,
          message,
          consent,
          honeypot,
          idempotencyKey,
          formLoadedAt,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao enviar mensagem.');
      }
      setProtocol(data.protocol);
      showToast({
        variant: 'success',
        title: 'Mensagem enviada com sucesso',
        description: `Protocolo ${data.protocol}. Responderemos em breve.`,
      });
      setName('');
      setContact('');
      setSubject('');
      setMessage('');
      setTurnstileToken('');
      setIdempotencyKey(
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().replace(/-/g, '')
          : `c_${Date.now()}_${Math.random().toString(36).slice(2)}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro de comunicação.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Erro ao enviar mensagem', description: msg });
    } finally {
      setSending(false);
    }
  };

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, gostaria de entrar em contacto.'
  )}`;

  const activeAddress = settings.address || AMA_TEC_INFO.address;
  const parsedMaps = parseGoogleMapsUrl(settings.googleMapsUrl);
  const activeCoords =
    parsedMaps.coordinates ||
    (typeof settings.googleMapsLat === 'number' &&
    typeof settings.googleMapsLng === 'number' &&
    Number.isFinite(settings.googleMapsLat) &&
    Number.isFinite(settings.googleMapsLng) &&
    !(settings.googleMapsLat === 0 && settings.googleMapsLng === 0)
      ? { lat: settings.googleMapsLat, lng: settings.googleMapsLng }
      : AMA_TEC_INFO.coordinates);

  const googleMapsLink =
    safeGoogleMapsHref(settings.googleMapsUrl) ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeAddress)}`;
  const directionsUrl = buildGoogleMapsDirectionsUrl({
    coordinates: activeCoords,
    address: activeAddress,
  });

  return (
    <>
      <SEOHead
        title="Contactos e Localização em Luanda | Ama Tec"
        description="Contacte a Ama Tec em Luanda: Golf 2, Rua dos Príncipes. WhatsApp +244 930 372 597, Telefone +244 951 158 866, Email geral@amatec.ao e mapa Google Maps."
        path="/contactos"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Atendimento Directo & Localização Real
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Contactos e localização</h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Fale com a nossa equipa por WhatsApp, telefone, email ou localize a oficina da Ama Tec directamente pelo Google Maps.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Separadores de Contactos e Google Maps"
            className="inline-flex flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'contact'}
              onClick={() => switchTab('contact')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'contact'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Contactos & Mensagem
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'maps'}
              onClick={() => switchTab('maps')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'maps'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Google Maps & Localização
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={googleMapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F2B84B]" />
              <span>Abrir Link no Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5 text-[#123E68]" />
              <span>Como chegar</span>
            </a>
          </div>
        </div>

        {activeTab === 'contact' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#123E68] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-bold text-[#0B1F3A]">Morada oficial</h2>
                      <p className="text-sm text-slate-600 mt-0.5">{activeAddress}</p>
                      <button
                        type="button"
                        onClick={() => switchTab('maps')}
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#123E68] hover:underline"
                      >
                        Ver na aba Google Maps →
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-[#123E68] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-bold text-[#0B1F3A]">Telefones & WhatsApp</h2>
                      <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
                        WhatsApp Principal: {settings.whatsappNumber}
                      </p>
                      <p className="text-sm text-slate-600 tabular-nums">
                        Secundário: {settings.phoneSecondary}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-[#123E68] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-bold text-[#0B1F3A]">Email institucional</h2>
                      <a href={`mailto:${settings.email}`} className="text-sm text-[#123E68] hover:underline">
                        {settings.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-[#123E68] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-bold text-[#0B1F3A]">Horário de atendimento</h2>
                      <p className="text-sm text-slate-600 mt-0.5">{settings.businessHoursWeekdays}</p>
                      <p className="text-sm text-slate-600">{settings.businessHoursSaturday}</p>
                      {settings.businessHoursSunday && (
                        <p className="text-sm text-slate-600">{settings.businessHoursSunday}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('whatsapp_click', '/contactos')}
                      className="px-4 py-2.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
                    >
                      Abrir WhatsApp
                    </a>
                    <Link
                      to="/agendamento"
                      className="px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
                    >
                      Agendar assistência
                    </Link>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-bold text-[#0B1F3A]">YouTube, Galeria & Redes Sociais</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <Link
                        to="/portfolio?aba=videos"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F5F8FB] border border-slate-200 text-[#0B1F3A] hover:border-[#123E68]"
                      >
                        Galeria de Vídeos
                      </Link>
                      {[
                        { label: 'YouTube', url: safeExternalHref(settings.youtubeUrl) },
                        { label: 'Facebook', url: safeExternalHref(settings.facebookUrl) },
                        { label: 'Instagram', url: safeExternalHref(settings.instagramUrl) },
                        { label: 'TikTok', url: safeExternalHref(settings.tiktokUrl) },
                        { label: 'LinkedIn', url: safeExternalHref(settings.linkedinUrl) },
                      ]
                        .filter((item): item is { label: string; url: string } => Boolean(item.url))
                        .map((item) => (
                          <a
                            key={item.label}
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-[#123E68] hover:bg-slate-50"
                          >
                            <span>{item.label}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
                <h2 className="text-xl font-bold text-[#0B1F3A] mb-4">Enviar mensagem</h2>

                {protocol ? (
                  <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Mensagem recebida · Protocolo {protocol}</span>
                    </div>
                    <p className="text-sm text-emerald-800">
                      A equipa da Ama Tec responderá pelos contactos fornecidos durante o horário de atendimento.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                      type="text"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      className="hidden"
                      tabIndex={-1}
                      aria-hidden="true"
                    />
                    {errorMsg && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                        {errorMsg}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="c-name" className="block text-xs font-semibold text-slate-700 mb-1">
                          Nome *
                        </label>
                        <input
                          id="c-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                        />
                      </div>
                      <div>
                        <label htmlFor="c-contact" className="block text-xs font-semibold text-slate-700 mb-1">
                          Telefone ou Email *
                        </label>
                        <input
                          id="c-contact"
                          type="text"
                          required
                          value={contact}
                          onChange={(e) => setContact(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="c-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                        Assunto
                      </label>
                      <input
                        id="c-subject"
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label htmlFor="c-msg" className="block text-xs font-semibold text-slate-700 mb-1">
                        Mensagem *
                      </label>
                      <textarea
                        id="c-msg"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                      />
                    </div>
                    <label className="flex items-start gap-2.5 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-0.5 accent-[#0B1F3A]"
                      />
                      <span>
                        Concordo com o tratamento dos dados de contacto nos termos da{' '}
                        <Link to="/politica-de-privacidade" className="underline text-[#123E68]">
                          Política de Privacidade
                        </Link>
                        .
                      </span>
                    </label>
                    <TurnstileWidget onToken={setTurnstileToken} />
                    <ActionSaveButton
                      status={sending ? 'saving' : errorMsg ? 'error' : 'idle'}
                      idleLabel="Enviar mensagem"
                      savingLabel="A enviar mensagem..."
                      errorLabel="Tentar enviar novamente"
                      className="px-5 py-2.5 text-sm font-semibold"
                    />
                  </form>
                )}
              </div>
            </div>

            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <h2 className="text-xl font-bold text-[#0B1F3A]">
                  Mapa de localização — Golf 2, Luanda
                </h2>
                <button
                  type="button"
                  onClick={() => switchTab('maps')}
                  className="text-xs font-semibold text-[#123E68] hover:underline w-fit"
                >
                  Abrir vista dedicada Google Maps →
                </button>
              </div>
              <LocationMap />
            </div>
          </div>
        )}

        {activeTab === 'maps' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#123E68]" />
                  {settings.googleMapsLabel || parsedMaps.placeLabel || 'Ama Tec — Sede & Oficina (Golf 2, Luanda)'}
                </h2>
                <p className="text-sm text-slate-600">{activeAddress}</p>
                <p className="text-xs font-mono text-slate-500 tabular-nums">
                  Coordenadas GPS: {activeCoords.lat.toFixed(5)}, {activeCoords.lng.toFixed(5)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={googleMapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
                >
                  <span>Abrir no Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e]"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Traçar Rota (Direcções)</span>
                </a>
              </div>
            </div>

            <LocationMap heightClassName="h-[460px]" />

            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Prefere entregar o equipamento na oficina ou agendar visita técnica?
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {settings.businessHoursWeekdays} · {settings.businessHoursSaturday}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => switchTab('contact')}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                >
                  Enviar mensagem
                </button>
                <Link
                  to="/agendamento"
                  className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
                >
                  Agendar assistência
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
