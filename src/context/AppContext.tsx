import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, isBootstrappedAdminEmail } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultContent';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { SiteSettingsRecord } from '../types/erp';

const SETTINGS_SWR_KEY = 'site_settings_general';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  settings: SiteSettingsRecord;
  mapsQuotaExceeded: boolean;
  trackEvent: (event: 'pageview' | 'whatsapp_click' | 'ai_session', path?: string, equipmentSlug?: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getVisitorId(): string {
  try {
    const key = 'amatec_vid';
    let id = localStorage.getItem(key);
    if (!id) {
      id = `v_${Math.random().toString(36).slice(2)}_${Date.now()}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'anonymous_session';
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState<SiteSettingsRecord>(() => ({
    ...DEFAULT_SITE_SETTINGS,
    ...(readSwrCache<SiteSettingsRecord>(SETTINGS_SWR_KEY) || {}),
  }));
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        if (isBootstrappedAdminEmail(currentUser.email)) {
          setIsAdmin(true);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
            setIsAdmin(adminDoc.exists() && adminDoc.data()?.role === 'admin');
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'site_settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          const merged = { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as SiteSettingsRecord) };
          setSettings(merged);
          writeSwrCache(SETTINGS_SWR_KEY, merged);
        }
      },
      () => {
        // Keep stale cached settings or defaults when offline
      }
    );
    return () => unsub();
  }, []);

  const trackEvent = useCallback(
    (event: 'pageview' | 'whatsapp_click' | 'ai_session', path?: string, equipmentSlug?: string) => {
      try {
        void fetch('/api/metrics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event,
            path,
            equipmentSlug,
            visitorId: getVisitorId(),
          }),
        });
      } catch {
        // Non-blocking telemetry
      }
    },
    []
  );

  return (
    <AppContext.Provider
      value={{ user, authReady, isAdmin, settings, mapsQuotaExceeded, trackEvent }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext deve ser usado dentro de AppProvider');
  return ctx;
}
