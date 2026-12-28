import { useEffect, useState } from 'react';
import { Check, Eye, Layers, Sparkles, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { Language } from '../lib/types';
import {
  UI_DESIGN_CONCEPTS,
  resolveConceptForPreset,
  type UiDesignConcept,
  type UiThemePreset,
} from '../lib/uiThemeCatalog';

interface UiStudioModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  activeTheme: UiThemePreset;
  onSelectTheme: (preset: UiThemePreset) => void;
}

export function UiStudioModal({
  open,
  onClose,
  lang,
  activeTheme,
  onSelectTheme,
}: UiStudioModalProps) {
  const km = lang === 'km';
  const activeConcept = resolveConceptForPreset(activeTheme);
  const [zoomedConcept, setZoomedConcept] = useState<UiDesignConcept | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomedConcept) {
          setZoomedConcept(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, zoomedConcept, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={km ? 'ជ្រើសរើសប្លង់ UI ថ្មីទាំង ៣ ម៉ូដ' : 'UI Architecture Studio — Choose from 3 Designs'}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0E131B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-700/40 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-50 sm:text-lg">
                {km
                  ? 'ស្ទូឌីយ៉ូជ្រើសរើសប្លង់ UI ថ្មី (៣ ជម្រើស Pro)'
                  : 'UI Architecture Studio — 3 Redesign Concepts'}
              </h2>
              <p className="text-xs text-slate-400">
                {km
                  ? 'ពិនិត្យមើលរូបភាពគំរូ UI ទាំង ៣ ប្លង់ ហើយចុច "អនុវត្តប្លង់នេះ" ដើម្បីផ្លាស់ប្តូរផ្ទៃកម្មវិធីទាំងមូលភ្លាមៗ។'
                  : 'Inspect all 3 visual UI concepts and apply any architecture live across the entire CyberVerse workspace.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={km ? 'បិទ' : 'Close'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#090C12] text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 UI Design Cards */}
        <div className="grid grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-3 lg:p-6">
          {UI_DESIGN_CONCEPTS.map((concept) => {
            const isSelected = activeConcept.id === concept.id;
            return (
              <article
                key={concept.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition-all ${
                  isSelected
                    ? 'border-emerald-400/70 bg-emerald-500/5 ring-1 ring-emerald-400/35'
                    : 'border-slate-700/50 bg-slate-950/35 hover:border-sky-400/45'
                }`}
              >
                <div>
                  {/* High-res UI Mockup Image */}
                  <div
                    data-keep-dark="true"
                    className="group relative aspect-video w-full overflow-hidden border-b border-slate-700/40 bg-slate-950"
                  >
                    <img
                      src={concept.imageSrc}
                      alt={km ? concept.nameKm : concept.nameEn}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <button
                      type="button"
                      onClick={() => setZoomedConcept(concept)}
                      className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-slate-950/85 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-sm transition hover:border-sky-400/60"
                    >
                      <Eye className="h-3.5 w-3.5 text-sky-400" />
                      <span>{km ? 'មើលរូបធំ' : 'Inspect'}</span>
                    </button>
                  </div>

                  {/* Concept Copy & Palette */}
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-sky-400">
                        {km ? `ជម្រើស ${concept.number}` : `CONCEPT ${concept.number}`}
                      </span>
                      <span className="font-mono text-slate-400">
                        {concept.isLight ? (km ? 'ផ្ទៃភ្លឺ (Light)' : 'Light Mode') : km ? 'ផ្ទៃងងឹត (Dark)' : 'Dark Mode'}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-display text-base font-bold text-slate-50">
                      {km ? concept.nameKm : concept.nameEn}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-400">
                      {km ? concept.taglineKm : concept.taglineEn}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {km ? concept.descriptionKm : concept.descriptionEn}
                    </p>

                    {/* Color Palette Strip */}
                    <div className="mt-3 flex items-center gap-2 border-t border-slate-700/35 pt-3">
                      {concept.palette.map((sw) => (
                        <div key={sw.label} className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <span
                            className="h-3.5 w-3.5 rounded border border-white/20 shrink-0"
                            style={{ backgroundColor: sw.hex }}
                            aria-hidden="true"
                          />
                          <span className="font-mono">{sw.label}</span>
                        </div>
                      ))}
                    </div>

                    <ul className="mt-3 space-y-1.5 border-t border-slate-700/35 pt-3 text-[11px] text-slate-300">
                      {(km ? concept.highlightsKm : concept.highlightsEn).map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span aria-hidden="true" className="font-bold text-sky-400">·</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Action Button */}
                <div className="border-t border-slate-700/35 p-4 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectTheme(concept.preset)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all whitespace-nowrap ${
                      isSelected
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-700 bg-[#090C12] text-slate-100 hover:border-sky-400/60 hover:bg-slate-800'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-4 w-4 stroke-[2.5]" />
                        <span>{km ? 'កំពុងប្រើប្លង់នេះ' : 'Active UI Layout'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                        <span>{km ? 'ជ្រើសរើស & អនុវត្តប្លង់នេះ' : 'Apply This UI Design'}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/40 px-5 py-3.5 text-xs sm:px-6">
          <span className="text-slate-400">
            {km
              ? `ប្លង់កំពុងប្រើ៖ ${activeConcept.nameKm} — អ្នកអាចប្តូរប្លង់ UI បានគ្រប់ពេលពីរបារខាងលើ។`
              : `Active layout: ${activeConcept.nameEn} — Switch anytime from the top header or settings.`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-sky-500 px-4 py-2 font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
          >
            {km ? 'រួចរាល់' : 'Done'}
          </button>
        </div>
      </div>

      {/* Zoomed Full-Resolution Concept Lightbox */}
      {zoomedConcept && (
        <div
          data-keep-dark="true"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
          onClick={() => setZoomedConcept(null)}
        >
          <div
            data-keep-dark="true"
            className="relative w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-slate-100">
                  {km ? zoomedConcept.nameKm : zoomedConcept.nameEn}
                </p>
                <p className="text-[11px] text-slate-400">
                  {km ? zoomedConcept.taglineKm : zoomedConcept.taglineEn}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTheme(zoomedConcept.preset);
                    setZoomedConcept(null);
                  }}
                  className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                >
                  {km ? 'អនុវត្តប្លង់នេះ' : 'Apply This UI'}
                </button>
                <button
                  type="button"
                  onClick={() => setZoomedConcept(null)}
                  className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img
              src={zoomedConcept.imageSrc}
              alt={km ? zoomedConcept.nameKm : zoomedConcept.nameEn}
              className="max-h-[82dvh] w-full object-contain bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
