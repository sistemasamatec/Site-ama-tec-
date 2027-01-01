import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db, isBootstrappedAdminEmail } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultContent';
import { SERVICES_CATALOG, type ServicePageData } from '../data/services';
import { EQUIPMENT_CATALOG } from '../data/catalog';
import { defaultEquipmentToRecord, defaultServiceToRecord } from '../lib/erpService';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { EquipmentItemRecord, ServiceItemRecord, SiteSettingsRecord } from '../types/erp';

const SETTINGS_SWR_KEY = 'site_settings_general';
const SERVICES_SWR_KEY = 'public_services_published';
const EQUIPMENTS_SWR_KEY = 'public_equipments_published';

function sortByNumber(list: ServiceItemRecord[]): ServiceItemRecord[] {
  return [...list].sort((a, b) => {
    const na = Number.parseInt(a.number, 10);
    const nb = Number.parseInt(b.number, 10);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return (a.number || '').localeCompare(b.number || '') || a.title.localeCompare(b.title);
  });
}

function sortEquipmentsList(list: EquipmentItemRecord[]): EquipmentItemRecord[] {
  const catOrder: Record<string, number> = {
    domesticos: 1,
    'comerciais-industriais': 2,
    'eletronica-informatica': 3,
  };
  return [...list].sort((a, b) => {
    const ca = catOrder[a.categoryId] || 9;
    const cb = catOrder[b.categoryId] || 9;
    if (ca !== cb) return ca - cb;
    return a.name.localeCompare(b.name, 'pt');
  });
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  settings: SiteSettingsRecord;
  services: ServicePageData[];
  servicesManaged: boolean;
  equipments: EquipmentItemRecord[];
  equipmentsManaged: boolean;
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
  const [remoteServices, setRemoteServices] = useState<ServiceItemRecord[]>(() => {
    return readSwrCache<ServiceItemRecord[]>(SERVICES_SWR_KEY) || [];
  });
  const [remoteEquipments, setRemoteEquipments] = useState<EquipmentItemRecord[]>(() => {
    return readSwrCache<EquipmentItemRecord[]>(EQUIPMENTS_SWR_KEY) || [];
  });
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

  useEffect(() => {
    const q = query(collection(db, 'services'), where('published', '==', true), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = sortByNumber(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as ServiceItemRecord),
          }))
        );
        setRemoteServices(list);
        writeSwrCache(SERVICES_SWR_KEY, list);
      },
      () => {
        // Mantém cache local ou lista padrão caso offline ou regras ainda em propagação
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'equipments'), where('published', '==', true), limit(200));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = sortEquipmentsList(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as EquipmentItemRecord),
          }))
        );
        setRemoteEquipments(list);
        writeSwrCache(EQUIPMENTS_SWR_KEY, list);
      },
      () => {
        // Mantém cache local ou os 33 equipamentos padrão caso offline ou regras em propagação
      }
    );
    return () => unsub();
  }, []);

  const servicesManaged = Boolean(settings.servicesManaged) || remoteServices.length > 0;
  const equipmentsManaged = Boolean(settings.equipmentsManaged) || remoteEquipments.length > 0;

  const services = useMemo<ServicePageData[]>(() => {
    if (servicesManaged) {
      return remoteServices.filter((s) => s.published !== false);
    }
    return SERVICES_CATALOG.map((s) => defaultServiceToRecord(s));
  }, [remoteServices, servicesManaged]);

  const equipments = useMemo<EquipmentItemRecord[]>(() => {
    if (equipmentsManaged) {
      return remoteEquipments.filter((e) => e.published !== false);
    }
    return EQUIPMENT_CATALOG.map((e) => defaultEquipmentToRecord(e));
  }, [remoteEquipments, equipmentsManaged]);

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
      value={{
        user,
        authReady,
        isAdmin,
        settings,
        services,
        servicesManaged,
        equipments,
        equipmentsManaged,
        mapsQuotaExceeded,
        trackEvent,
      }}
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
