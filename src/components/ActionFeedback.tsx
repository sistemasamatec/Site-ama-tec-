import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';

export type ActionButtonStatus = 'idle' | 'saving' | 'success' | 'error';

export interface InlineActionStatus {
  type: 'success' | 'error';
  message: string;
}

export function useActionFeedbackRegistry() {
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [pulseMap, setPulseMap] = useState<Record<string, 'success' | 'error'>>({});
  const [inlineMap, setInlineMap] = useState<Record<string, InlineActionStatus>>({});
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current.clear();
    };
  }, []);

  const schedulePulseClear = useCallback((key: string, ms = 3200) => {
    const existing = timersRef.current.get(key);
    if (existing !== undefined) {
      window.clearTimeout(existing);
    }
    const timer = window.setTimeout(() => {
      setPulseMap((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      timersRef.current.delete(key);
    }, ms);
    timersRef.current.set(key, timer);
  }, []);

  const startAction = useCallback((key: string) => {
    setSavingKey(key);
    setPulseMap((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const markSuccess = useCallback(
    (key: string, message: string, inlineKey = key) => {
      setSavingKey((curr) => (curr === key ? null : curr));
      setPulseMap((prev) => ({ ...prev, [key]: 'success' }));
      setInlineMap((prev) => ({ ...prev, [inlineKey]: { type: 'success', message } }));
      schedulePulseClear(key, 3200);
    },
    [schedulePulseClear]
  );

  const markError = useCallback(
    (key: string, message: string, inlineKey = key) => {
      setSavingKey((curr) => (curr === key ? null : curr));
      setPulseMap((prev) => ({ ...prev, [key]: 'error' }));
      setInlineMap((prev) => ({ ...prev, [inlineKey]: { type: 'error', message } }));
      schedulePulseClear(key, 4200);
    },
    [schedulePulseClear]
  );

  const clearInline = useCallback((inlineKey: string) => {
    setInlineMap((prev) => {
      if (!(inlineKey in prev)) return prev;
      const next = { ...prev };
      delete next[inlineKey];
      return next;
    });
  }, []);

  const getButtonStatus = useCallback(
    (key: string): ActionButtonStatus => {
      if (savingKey === key) return 'saving';
      return pulseMap[key] ?? 'idle';
    },
    [savingKey, pulseMap]
  );

  return {
    savingKey,
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  };
}

interface ActionSaveButtonProps {
  status: ActionButtonStatus;
  idleLabel: string;
  savingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  type?: 'submit' | 'button';
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  className?: string;
  idleIcon?: React.ReactNode;
}

export function ActionSaveButton({
  status,
  idleLabel,
  savingLabel = 'A guardar...',
  successLabel = 'Feito!',
  errorLabel = 'Erro ao guardar',
  type = 'submit',
  onClick,
  disabled = false,
  variant = 'primary',
  className = '',
  idleIcon,
}: ActionSaveButtonProps) {
  const isBusy = status === 'saving';

  const variantClasses =
    status === 'saving'
      ? 'bg-[#123E68] text-white ring-2 ring-[#F2B84B]/80 shadow-md shadow-[#F2B84B]/20'
      : status === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300 shadow-lg shadow-emerald-500/30'
      : status === 'error'
      ? 'bg-red-700 hover:bg-red-800 text-white ring-2 ring-red-300 shadow-lg shadow-red-500/25'
      : variant === 'secondary'
      ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-[#123E68]'
      : 'bg-[#0B1F3A] text-white hover:bg-[#123E68] focus-visible:ring-2 focus-visible:ring-[#F2B84B]';

  const label =
    status === 'saving'
      ? savingLabel
      : status === 'success'
      ? successLabel
      : status === 'error'
      ? errorLabel
      : idleLabel;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isBusy}
      aria-live="polite"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-bold transition-all duration-200 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer ${variantClasses} ${className}`}
    >
      {status === 'saving' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : status === 'success' ? (
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      ) : status === 'error' ? (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      ) : (
        idleIcon
      )}
      <span>{label}</span>
    </button>
  );
}

interface InlineActionBannerProps {
  status?: InlineActionStatus;
  onDismiss?: () => void;
}

export function InlineActionBanner({ status, onDismiss }: InlineActionBannerProps) {
  if (!status) return null;
  const isError = status.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border flex items-center justify-between gap-2 transition-all ${
        isError
          ? 'bg-red-50 border-red-300 text-red-900'
          : 'bg-emerald-50 border-emerald-300 text-emerald-900'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isError ? (
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
        )}
        <span className="leading-snug">{status.message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className={`p-1 rounded-md shrink-0 cursor-pointer ${
            isError ? 'text-red-700 hover:bg-red-100' : 'text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
