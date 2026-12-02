import { useState, useCallback } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink } from 'lucide-react';
import { AMA_TEC_INFO } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function AmaTecMarker() {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const handleClose = useCallback(() => setInfoOpen(false), []);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={AMA_TEC_INFO.coordinates}
        onClick={() => setInfoOpen((prev) => !prev)}
        title="Ama Tec — Golf 2, Rua dos Príncipes, Luanda"
      >
        <Pin background="#0B1F3A" borderColor="#F2B84B" glyphColor="#F2B84B" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={handleClose} maxWidth={240}>
          <div className="text-xs text-[#0B1F3A] p-1 space-y-1">
            <p className="font-bold">Ama Tec — Sede & Oficina</p>
            <p className="text-slate-600">{AMA_TEC_INFO.address}</p>
            <p className="text-slate-600 tabular-nums">{AMA_TEC_INFO.whatsappPrimary}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function LocationMap() {
  const { mapsQuotaExceeded } = useAppContext();
  const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'Golf 2 Rua dos Principes Luanda Angola'
  )}`;

  if (!MAPS_API_KEY || mapsQuotaExceeded) {
    return (
      <div className="h-[380px] rounded-2xl border border-slate-200 bg-white flex flex-col items-center justify-center p-6 text-center">
        <MapPin className="w-8 h-8 text-[#0B1F3A] mb-3" />
        <h4 className="text-base font-bold text-[#0B1F3A]">Ama Tec — Golf 2, Luanda</h4>
        <p className="text-sm text-slate-600 mt-1 max-w-sm">{AMA_TEC_INFO.address}</p>
        <a
          href={externalMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg hover:bg-[#123E68]"
        >
          Abrir no Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="h-[380px] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
      <APIProvider apiKey={MAPS_API_KEY} language="pt" region="AO">
        <Map
          mapId="DEMO_MAP_ID"
          defaultCenter={AMA_TEC_INFO.coordinates}
          defaultZoom={15}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <AmaTecMarker />
        </Map>
      </APIProvider>
    </div>
  );
}
