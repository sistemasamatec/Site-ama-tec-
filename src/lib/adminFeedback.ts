export function formatAdminErrorMessage(err: unknown, fallback: string): string {
  let raw = '';
  if (err instanceof Error) {
    raw = err.message || '';
  } else if (typeof err === 'string') {
    raw = err;
  }

  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: string };
      if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        raw = parsed.error.trim();
      }
    } catch {
      // Keep original text
    }
  } else {
    raw = trimmed;
  }

  const lower = raw.toLowerCase();
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Não foi possível guardar: permissões insuficientes ou campos inválidos segundo as regras do Firestore.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Quota diária do Firestore excedida. Tente novamente mais tarde ou verifique o plano Firebase.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('unavailable')) {
    return 'Falha de ligação ao servidor. Verifique a sua ligação e tente novamente.';
  }

  return raw;
}
