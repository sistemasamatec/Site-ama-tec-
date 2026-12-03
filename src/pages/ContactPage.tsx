import React, { useState } from 'react';
import { TurnstileWidget, TURNSTILE_SITE_KEY } from '../components/TurnstileWidget';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, CheckCircle2, Loader2, ExternalLink } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { LocationMap } from '../components/LocationMap';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { safeExternalHref } from '../lib/mediaHelpers';

export function ContactPage() {
  const { settings, trackEvent } = useAppContext();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [sending, setSending] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [protocol, setProtocol] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formLoadedAt] = useState(() => Date.now());
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '')
      : `c_${Date.now()}_${Math.random().toString(36).slice(2)}`
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMsg('Confirme a verificação anti-spam antes de enviar.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, contact, subject, message, consent, honeypot, idempotencyKey, formLoadedAt, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao enviar mensagem.');
      }
      setProtocol(data.protocol);
      setName('');
      setContact('');
      setSubject('');
      setMessage('');
      setIdempotencyKey(
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().replace(/-/g, '')
          : `c_${Date.now()}_${Math.random().toString(36).slice(2)}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro de comunicação.');
    } finally {
      setSending(false);
    }
  };

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, gostaria de entrar em contacto.'
  )}`;

  return (
    <>
      <SEOHead
        title="Contactos e Localização em Luanda | Ama Tec"
        description="Contacte a Ama Tec em Luanda: Golf 2, Rua dos Príncipes. WhatsApp +244 930 372 597, Telefone +244 951 158 866 e Email geral@amatec.ao."
        path="/contactos"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">Atendimento Directo</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Contactos e localização</h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Fale com a nossa equipa por WhatsApp, telefone, email ou visite a nossa oficina no Golf 2, Luanda.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#123E68] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-[#0B1F3A]">Morada oficial</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{settings.address || AMA_TEC_INFO.address}</p>
                  <p className="text-sm text-slate-600 mt-0.5">{AMA_TEC_INFO.secondaryAddress}</p>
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
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68] disabled:opacity-60"
                >
                  {sending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Enviar mensagem
                </button>
              </form>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-[#0B1F3A] mb-4">Mapa de localização — Golf 2, Luanda</h2>
          <LocationMap />
        </div>
      </section>
    </>
  );
}
