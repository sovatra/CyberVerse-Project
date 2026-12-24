import { useEffect } from 'react';
import { Check, Palette, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  BRAND_LOGO_OPTIONS,
  DEFAULT_BRAND_LOGO_ID,
  saveBrandLogoId,
  type BrandLogoId,
} from '../lib/logoCatalog';
import type { Language } from '../lib/types';
import { CyberVerseBrandEmblem, useSelectedBrandLogoId } from './CyberVerseLogo';

interface LogoStudioModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function LogoStudioModal({ open, onClose, lang }: LogoStudioModalProps) {
  const isKm = lang === 'km';
  const activeLogoId = useSelectedBrandLogoId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleSelect = (id: BrandLogoId) => {
    saveBrandLogoId(id);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={isKm ? 'ជ្រើសរើសឡូហ្គោ CyberVerse (12 ម៉ូដ)' : 'Choose CyberVerse Logo (12 Designs)'}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-sky-400/30 bg-[#0A1120]/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-50">
                {isKm
                  ? 'ជ្រើសរើសឡូហ្គោថ្មី CyberVerse (១២ ម៉ូដ)'
                  : 'CyberVerse Logo Studio — 12 Designs to Choose'}
              </h2>
              <p className="text-xs text-slate-400">
                {isKm
                  ? 'ចុចលើឡូហ្គោណាមួយដើម្បីសាកល្បងប្តូរភ្លាមៗក្នុងកម្មវិធី (01–06 ជារូបភាព 3D HD · 07–12 ជា Vector SVG)។'
                  : 'Click any option to preview & apply live across CyberVerse (#01–#06 HD 3D Art · #07–#12 Crisp Vector SVG).'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isKm ? 'បិទ' : 'Close'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Grid of 12 Logos */}
        <div className="grid grid-cols-2 gap-3.5 overflow-y-auto p-5 sm:grid-cols-3 lg:grid-cols-4">
          {BRAND_LOGO_OPTIONS.map((option) => {
            const active = option.id === activeLogoId;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleSelect(option.id)}
                className={`group relative flex flex-col items-center rounded-2xl border p-4 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  active
                    ? 'border-emerald-400/70 bg-emerald-500/10 shadow-[0_0_24px_-8px_rgba(16,185,129,0.5)]'
                    : 'border-slate-800 bg-slate-950/55 hover:border-sky-400/45 hover:bg-slate-900/75'
                }`}
              >
                <div className="mb-2.5 flex w-full items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                      #{option.number}
                    </span>
                    {option.id === DEFAULT_BRAND_LOGO_ID && (
                      <span className="rounded border border-teal-400/40 bg-teal-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-teal-200">
                        {isKm ? 'ដើម' : 'Default'}
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                      option.kind === 'image'
                        ? 'border-sky-400/35 bg-sky-500/10 text-sky-300'
                        : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    {option.kind === 'image' ? '3D HD' : 'SVG'}
                  </span>
                </div>

                <div className="relative mb-3 flex h-24 w-24 items-center justify-center rounded-2xl bg-[#070B14] p-1.5 ring-1 ring-white/5 transition-transform group-hover:scale-105">
                  <CyberVerseBrandEmblem logoId={option.id} size={84} className="rounded-xl" />
                  {active && (
                    <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0A1120] bg-emerald-400 text-slate-950 shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold text-slate-100">
                  {isKm ? option.nameKm : option.name}
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                  {isKm ? option.styleKm : option.style}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 px-6 py-3.5 text-xs">
          <span className="text-slate-400">
            {isKm
              ? '#04 (Orbital Core Sphere) ត្រូវបានកំណត់ជាឡូហ្គោផ្លូវការ & icon ដំឡើង — ប៉ុន្តែអ្នកអាចប្តូរទៅម៉ូដណាមួយក្នុងចំណោម ១២ នេះបានគ្រប់ពេល!'
              : '#04 (Orbital Core Sphere) is baked as the official app icon & default — all 12 designs stay available to switch anytime.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-500 px-4 py-2 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            {isKm ? 'រួចរាល់' : 'Done'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
