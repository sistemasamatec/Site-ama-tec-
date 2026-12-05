import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  APIProvider,
  Map as GoogleMapCanvas,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink, Navigation } from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import {
  buildGoogleMapsDirectionsUrl,
  parseGoogleMapsUrl,
  safeGoogleMapsHref,
} from '../lib/mediaHelpers';
import type { SiteSettingsRecord } from '../types/erp';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function isValidCoordPair(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function MapCameraSync({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  const prevRef = useRef<string>('');

  useEffect(() => {
    if (!map) return;
    const key = `${center.lat.toFixed(6)},${center.lng.toFixed(6)}`;
    if (prevRef.current && prevRef.current !== key) {
      map.panTo(center);
    }
    prevRef.current = key;
  }, [map, center]);

  return null;
}

function PlacesQueryResolver({
  queryText,
  onResolved,
}: {
  queryText: string | null;
  onResolved: (coords: { lat: number; lng: number }, formattedAddress?: string) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const lastFetchedKeyRef = useRef<string>('');
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const onResolvedRef = useRef(onResolved);
  onResolvedRef.current = onResolved;

  useEffect(() => {
    const cleanQuery = (queryText || '').trim();
    if (!placesLib || !cleanQuery || cleanQuery.length < 3) return;
    if (lastFetchedKeyRef.current === cleanQuery) return;
    if (inFlightRef.current?.key === cleanQuery) return;

    let cancelled = false;
    const promise = (async () => {
      try {
        const result = await placesLib.Place.searchByText({
          textQuery: cleanQuery,
          fields: ['location', 'formattedAddress'],
          language: 'pt',
          region: 'AO',
          maxResultCount: 1,
        });
        lastFetchedKeyRef.current = cleanQuery;
        if (cancelled) return;
        const first = result.places?.[0];
        const loc = first?.location;
        if (loc) {
          onResolvedRef.current(
            { lat: loc.lat(), lng: loc.lng() },
            first?.formattedAddress || undefined
          );
        }
      } catch (err) {
        lastFetchedKeyRef.current = cleanQuery;
        const msg = String(err || '');
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } finally {
        if (inFlightRef.current?.key === cleanQuery) {
          inFlightRef.current = null;
        }
      }
    })();

    inFlightRef.current = { key: cleanQuery, promise };
    return () => {
      cancelled = true;
    };
  }, [placesLib, queryText]);

  return null;
}

function AmaTecMarker({
  position,
  label,
  address,
  externalUrl,
}: {
  position: { lat: number; lng: number };
  label: string;
  address: string;
  externalUrl: string;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const handleClose = useCallback(() => setInfoOpen(false), []);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        onClick={() => setInfoOpen((prev) => !prev)}
        title={label}
      >
        <Pin background="#0B1F3A" borderColor="#F2B84B" glyphColor="#F2B84B" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={handleClose} maxWidth={260}>
          <div className="text-xs text-[#0B1F3A] p-1 space-y-1.5">
            <p className="font-bold">{label}</p>
            <p className="text-slate-600">{address}</p>
            <p className="text-slate-600 tabular-nums">{AMA_TEC_INFO.whatsappPrimary}</p>
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#123E68] hover:underline pt-0.5"
            >
              Abrir no Google Maps
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function LocationMap({
  previewSettings,
  heightClassName = 'h-[380px]',
  showActionsBar = true,
}: {
  previewSettings?: Partial<SiteSettingsRecord>;
  heightClassName?: string;
  showActionsBar?: boolean;
} = {}) {
  const { settings, mapsQuotaExceeded } = useAppContext();

  const merged = useMemo(
    () => ({ ...settings, ...(previewSettings || {}) }),
    [settings, previewSettings]
  );

  const activeAddress = (merged.address || AMA_TEC_INFO.address).trim();
  const customMapsHref = safeGoogleMapsHref(merged.googleMapsUrl);
  const parsedLink = useMemo(() => parseGoogleMapsUrl(merged.googleMapsUrl), [merged.googleMapsUrl]);

  const [placesCoords, setPlacesCoords] = useState<{
    query: string;
    coords: { lat: number; lng: number };
    address?: string;
  } | null>(null);

  const resolvedCoordinates = useMemo(() => {
    if (parsedLink.coordinates) {
      return parsedLink.coordinates;
    }
    if (parsedLink.searchQuery && placesCoords?.query === parsedLink.searchQuery) {
      return placesCoords.coords;
    }
    if (isValidCoordPair(merged.googleMapsLat, merged.googleMapsLng)) {
      return { lat: merged.googleMapsLat as number, lng: merged.googleMapsLng as number };
    }
    return AMA_TEC_INFO.coordinates;
  }, [parsedLink, merged.googleMapsLat, merged.googleMapsLng, placesCoords]);

  const shouldQueryPlaces =
    Boolean(MAPS_API_KEY) &&
    !mapsQuotaExceeded &&
    !parsedLink.coordinates &&
    Boolean(parsedLink.searchQuery) &&
    parsedLink.searchQuery !== placesCoords?.query;

  const markerLabel =
    (merged.googleMapsLabel || '').trim() ||
    parsedLink.placeLabel ||
    'Ama Tec — Sede & Oficina (Golf 2, Luanda)';

  const externalMapUrl =
    customMapsHref ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      activeAddress || 'Golf 2 Rua dos Principes Luanda Angola'
    )}`;

  const directionsUrl = buildGoogleMapsDirectionsUrl({
    coordinates: resolvedCoordinates,
    address: activeAddress,
  });

  if (!MAPS_API_KEY || mapsQuotaExceeded) {
    return (
      <div className="space-y-3">
        <div
          className={`${heightClassName} rounded-2xl border border-slate-200 bg-white flex flex-col items-center justify-center p-6 text-center`}
        >
          <MapPin className="w-8 h-8 text-[#0B1F3A] mb-3" />
          <h4 className="text-base font-bold text-[#0B1F3A]">{markerLabel}</h4>
          <p className="text-sm text-slate-600 mt-1 max-w-sm">{activeAddress}</p>
          <p className="text-xs font-mono text-slate-500 mt-2 tabular-nums">
            {resolvedCoordinates.lat.toFixed(5)}, {resolvedCoordinates.lng.toFixed(5)}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={externalMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg hover:bg-[#123E68]"
            >
              Abrir no Google Maps
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-[#0B1F3A] text-xs font-semibold rounded-lg hover:bg-slate-50"
            >
              <Navigation className="w-3.5 h-3.5" />
              Obter Direcções
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={`${heightClassName} w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100`}
      >
        <APIProvider apiKey={MAPS_API_KEY} language="pt" region="AO">
          <GoogleMapCanvas
            mapId="DEMO_MAP_ID"
            defaultCenter={resolvedCoordinates}
            defaultZoom={15}
            gestureHandling="cooperative"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <MapCameraSync center={resolvedCoordinates} />
            {shouldQueryPlaces && (
              <PlacesQueryResolver
                queryText={parsedLink.searchQuery}
                onResolved={(coords, formattedAddress) => {
                  if (parsedLink.searchQuery) {
                    setPlacesCoords({
                      query: parsedLink.searchQuery,
                      coords,
                      address: formattedAddress,
                    });
                  }
                }}
              />
            )}
            <AmaTecMarker
              position={resolvedCoordinates}
              label={markerLabel}
              address={placesCoords?.address || activeAddress}
              externalUrl={externalMapUrl}
            />
          </GoogleMapCanvas>
        </APIProvider>
      </div>

      {showActionsBar && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0B1F3A] truncate">{markerLabel}</p>
            <p className="text-[11px] text-slate-600 truncate">
              {activeAddress} ·{' '}
              <span className="font-mono tabular-nums">
                {resolvedCoordinates.lat.toFixed(5)}, {resolvedCoordinates.lng.toFixed(5)}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={externalMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
            >
              <span>Abrir no Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50"
            >
              <Navigation className="w-3.5 h-3.5 text-[#123E68]" />
              <span>Como chegar</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
