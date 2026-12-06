import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, RotateCcw, X, Info } from 'lucide-react';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'error';
  durationMs?: number;
  undoLabel?: string;
  onUndo?: () => void | Promise<void>;
  onCommit?: () => void | Promise<void>;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string, runCommit?: boolean) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const pendingCommitsRef = useRef<Map<string, () => void | Promise<void>>>(new Map());

  const clearTimer = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t !== undefined) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
  }, []);

  const dismissToast = useCallback(
    (id: string, runCommit = false) => {
      clearTimer(id);
      const commitFn = pendingCommitsRef.current.get(id);
      pendingCommitsRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
      if (runCommit && commitFn) {
        void Promise.resolve(commitFn()).catch(() => undefined);
      }
    },
    [clearTimer]
  );

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>): string => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = toast.durationMs ?? (toast.onUndo ? 5200 : 3800);

      if (toast.onCommit) {
        pendingCommitsRef.current.set(id, toast.onCommit);
      }

      setToasts((prev) => {
        // Keep at most 3 concurrent toasts for uncluttered viewport
        const next = [...prev.slice(-2), { ...toast, id, durationMs }];
        return next;
      });

      const timer = window.setTimeout(() => {
        dismissToast(id, true);
      }, durationMs);
      timersRef.current.set(id, timer);
      return id;
    },
    [dismissToast]
  );

  const handleUndo = useCallback(
    (item: ToastItem) => {
      clearTimer(item.id);
      pendingCommitsRef.current.delete(item.id);
      setToasts((prev) => prev.filter((t) => t.id !== item.id));
      if (item.onUndo) {
        void Promise.resolve(item.onUndo()).catch(() => undefined);
      }
    },
    [clearTimer]
  );

  // Flush any deferred destructive commits cleanly if the tab closes
  useEffect(() => {
    const flushPending = () => {
      pendingCommitsRef.current.forEach((fn) => {
        try {
          void fn();
        } catch {
          // Ignore unload errors
        }
      });
      pendingCommitsRef.current.clear();
    };
    window.addEventListener('beforeunload', flushPending);
    return () => {
      window.removeEventListener('beforeunload', flushPending);
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-[calc(1rem+env(safe-area-inset-left,0px))] z-[80] flex flex-col gap-2.5 w-[calc(100vw-2rem)] sm:w-auto sm:min-w-[320px] sm:max-w-[440px] pointer-events-none"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => {
            const isError = item.variant === 'error';
            const isInfo = item.variant === 'info';
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: -24, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.8 }}
                drag="x"
                dragConstraints={{ left: -160, right: 80 }}
                dragElastic={0.2}
                onDragEnd={(_e, info) => {
                  if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 350) {
                    dismissToast(item.id, Boolean(item.onCommit));
                  }
                }}
                role="status"
                className={`pointer-events-auto relative overflow-hidden squircle-lg border shadow-2xl px-4 py-3 flex items-center gap-3 cursor-grab active:cursor-grabbing ${
                  isError
                    ? 'bg-red-950 text-white border-red-500/70 ring-1 ring-red-400/30'
                    : isInfo
                    ? 'bg-[#0B1F3A] text-white border-[#123E68] ring-1 ring-white/10'
                    : 'bg-[#0B1F3A] text-white border-emerald-400/50 ring-1 ring-emerald-400/20'
                }`}
              >
                <div className="shrink-0">
                  {isError ? (
                    <AlertCircle className="w-4 h-4 text-red-300" />
                  ) : isInfo ? (
                    <Info className="w-4 h-4 text-[#F2B84B]" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold leading-snug">{item.title}</p>
                  {item.description && (
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{item.description}</p>
                  )}
                </div>

                {item.onUndo && (
                  <button
                    type="button"
                    onClick={() => handleUndo(item)}
                    className="hit-slop inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#e5a93c] transition-colors shrink-0 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{item.undoLabel || 'Anular'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => dismissToast(item.id, Boolean(item.onCommit))}
                  aria-label="Fechar notificação"
                  className="hit-slop p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {item.onUndo && (
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: (item.durationMs || 5200) / 1000, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#F2B84B]"
                  />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast deve ser usado dentro de ToastProvider');
  return ctx;
}
