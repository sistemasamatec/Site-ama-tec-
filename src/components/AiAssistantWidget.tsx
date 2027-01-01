import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, X, Send, CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import { Skeleton } from './Skeleton';
import { SmartLink } from './SmartLink';
import { useAppContext } from '../context/AppContext';
import type { PendingServerIntake } from '../types/erp';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  createdRequest?: PendingServerIntake | null;
  suggestedLinks?: { label: string; url: string }[];
}

export function AiAssistantWidget() {
  const { trackEvent } = useAppContext();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Olá! Sou o Assistente Técnico IA da Ama Tec. Descreva o equipamento e o problema para analisarmos, ou indique os seus dados se quiser agendar assistência directamente para o nosso ERP.',
    },
  ]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sessionKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ai_${Date.now()}_${Math.random().toString(36).slice(2)}`
  );

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    const onOpenCustom = () => {
      setOpen(true);
      trackEvent('ai_session', location.pathname);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('amatec:open-ai-assistant', onOpenCustom);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('amatec:open-ai-assistant', onOpenCustom);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, location.pathname, trackEvent]);

  const handleOpen = () => {
    if (!open) {
      trackEvent('ai_session', location.pathname);
    }
    setOpen((v) => !v);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const updated: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(updated);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPath: location.pathname,
          idempotencyKey: `${sessionKeyRef.current}_${updated.length}`,
          messages: updated.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'model',
            text:
              data.error ||
              'Não foi possível concluir a resposta neste momento. Pode também preencher o formulário em /agendamento.',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'model',
            text: data.reply,
            createdRequest: data.createdRequest || null,
            suggestedLinks: Array.isArray(data.suggestedLinks) ? data.suggestedLinks : [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: 'Erro de ligação ao servidor. Tente novamente ou aceda ao formulário de agendamento.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Abrir Assistente Técnico IA Ama Tec"
        aria-expanded={open}
        className="inline-flex items-center gap-2 h-10 sm:h-11 px-3 sm:px-4 rounded-full bg-[#0B1F3A] text-white text-xs font-semibold border border-[#F2B84B]/50 shadow-lg hover:bg-[#123E68] transition-colors whitespace-nowrap"
      >
        <Bot className="w-4 h-4 text-[#F2B84B]" />
        <span>Assistente</span>
        <span className="hidden sm:inline -ml-1">IA</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 430, damping: 32, mass: 0.8 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 260 }}
            dragElastic={{ top: 0.04, bottom: 0.35 }}
            onDragEnd={(_e, info) => {
              if (info.offset.y > 95 || info.velocity.y > 420) {
                setOpen(false);
              }
            }}
            role="dialog"
            aria-label="Assistente Técnico IA Ama Tec"
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-[calc(1rem+env(safe-area-inset-right,0px))] z-50 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[75vh] flex flex-col bg-white border border-slate-200 squircle-xl shadow-2xl overflow-hidden origin-bottom-right"
          >
            {/* Mobile swipe-to-dismiss handle */}
            <div className="bg-[#0B1F3A] text-white px-4 pt-2 pb-3.5">
              <div className="sm:hidden flex justify-center pb-1.5">
                <div className="w-9 h-1 rounded-full bg-white/30" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Assistente Técnico Ama Tec</p>
                  <p className="text-xs text-slate-300">Triagem técnica e envio ao ERP</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-slate-300">
                    Esc
                  </kbd>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Fechar assistente"
                    className="hit-slop p-1.5 rounded-lg hover:bg-[#123E68] text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F8FB] min-h-[260px] max-h-[420px]"
            >
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] squircle-md px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-white border border-slate-200 text-[#0B1F3A]'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.createdRequest && (
                    <div className="mt-2 max-w-[88%] bg-emerald-50 border border-emerald-200 squircle-md p-3 text-xs text-emerald-950 space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        <span className="tabular-nums">
                          Pedido registado no ERP: {msg.createdRequest.requestCode}
                        </span>
                      </div>
                      <p>Equipamento: {msg.createdRequest.equipmentName}</p>
                      <p>Estado: {msg.createdRequest.status}</p>
                    </div>
                  )}

                  {msg.suggestedLinks && msg.suggestedLinks.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {msg.suggestedLinks.map((lnk, lIdx) => (
                        <SmartLink
                          key={lIdx}
                          to={lnk.url}
                          onClick={() => setOpen(false)}
                          className="hit-slop inline-flex items-center gap-1 text-xs font-medium text-[#123E68] hover:underline bg-white border border-slate-200 px-2.5 py-1 rounded-md"
                        >
                          {lnk.label}
                          <ArrowRight className="w-3 h-3" />
                        </SmartLink>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex flex-col items-start space-y-2" aria-busy="true" aria-label="A processar resposta">
                  <div className="w-[80%] rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-5/6" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 px-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>A analisar pedido...</span>
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={sendMessage}
              className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Descreva o equipamento ou peça ajuda..."
                className="flex-1 text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Enviar mensagem"
                className="hit-slop p-2.5 rounded-lg bg-[#0B1F3A] text-white hover:bg-[#123E68] disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
