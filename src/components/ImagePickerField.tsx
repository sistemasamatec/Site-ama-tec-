import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Upload, Loader2, FolderOpen, CheckCircle2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { isSafeImageUrl, uploadAdminImageFile } from '../lib/mediaHelpers';

export interface GalleryImageOption {
  filename: string;
  url: string;
}

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  getIdToken: () => Promise<string>;
  galleryOptions: GalleryImageOption[];
  onUploaded?: () => void;
  placeholder?: string;
}

export function ImagePickerField({
  label,
  value,
  onChange,
  getIdToken,
  galleryOptions,
  onUploaded,
  placeholder = 'https://... ou /uploads/...',
}: ImagePickerFieldProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadedMsg, setUploadedMsg] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    setPreviewFailed(false);
  }, [value]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadedMsg(null);
    setUploading(true);
    try {
      const token = await getIdToken();
      const uploadedUrl = await uploadAdminImageFile(file, token);
      onChange(uploadedUrl);
      onUploaded?.();
      setUploadedMsg('Imagem carregada com sucesso. Clique em Guardar para aplicar no site.');
      showToast({
        variant: 'success',
        title: 'Imagem carregada',
        description: 'Clique no botão Guardar para aplicar a alteração.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar imagem.';
      setErrorMsg(msg);
      showToast({ variant: 'error', title: 'Erro ao carregar imagem', description: msg });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="w-16 h-12 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
          {isSafeImageUrl(value) && !previewFailed ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setPreviewFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className={`w-4 h-4 ${previewFailed ? 'text-amber-600' : 'text-slate-400'}`} />
          )}
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => {
            setErrorMsg(null);
            setUploadedMsg(null);
            setPreviewFailed(false);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300"
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60 whitespace-nowrap cursor-pointer ${
              uploading
                ? 'bg-[#123E68] text-white ring-2 ring-[#F2B84B]/80'
                : uploadedMsg
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 ring-2 ring-emerald-300'
                : 'bg-[#0B1F3A] text-white hover:bg-[#123E68]'
            }`}
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : uploadedMsg ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{uploading ? 'A enviar...' : uploadedMsg ? 'Carregada!' : 'Carregar'}</span>
          </button>

          {galleryOptions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowGallery((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#123E68]" />
              <span>Galeria</span>
            </button>
          )}
        </div>
      </div>

      {previewFailed && value.trim() && !uploadedMsg && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
          Ficheiro indisponível neste servidor ({value.startsWith('/uploads/') ? 'envio anterior em armazenamento temporário' : 'verifique a ligação'}). Carregue novamente a imagem ou escolha uma opção da Galeria.
        </p>
      )}
      {errorMsg && (
        <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 font-medium">
          {errorMsg}
        </p>
      )}
      {uploadedMsg && (
        <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 font-medium flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>{uploadedMsg}</span>
        </p>
      )}

      {showGallery && galleryOptions.length > 0 && (
        <div className="p-3 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-2">
          <p className="text-[11px] font-semibold text-slate-600">
            Clique numa imagem da biblioteca para seleccionar:
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-44 overflow-y-auto">
            {galleryOptions.map((opt) => (
              <button
                key={opt.url}
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setPreviewFailed(false);
                  setUploadedMsg('Imagem seleccionada da biblioteca. Clique em Guardar para aplicar no site.');
                  onChange(opt.url);
                  setShowGallery(false);
                }}
                className={`rounded-lg overflow-hidden border text-left transition-all ${
                  value === opt.url
                    ? 'border-[#0B1F3A] ring-2 ring-[#F2B84B]'
                    : 'border-slate-200 hover:border-[#123E68]'
                }`}
                title={opt.filename}
              >
                <div className="aspect-[4/3] bg-slate-200">
                  <img
                    src={opt.url}
                    alt={opt.filename}
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
