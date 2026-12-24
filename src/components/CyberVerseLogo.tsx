import { useEffect, useState } from 'react';
import {
  BRAND_LOGO_CHANGE_EVENT,
  findBrandLogo,
  getSavedBrandLogoId,
  type BrandLogoId,
} from '../lib/logoCatalog';

interface CyberVerseLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  logoId?: BrandLogoId;
}

export function useSelectedBrandLogoId(): BrandLogoId {
  const [logoId, setLogoId] = useState<BrandLogoId>(() => getSavedBrandLogoId());

  useEffect(() => {
    const handler = (event: Event) => {
      const next = (event as CustomEvent<BrandLogoId>).detail;
      if (next) setLogoId(next);
    };
    window.addEventListener(BRAND_LOGO_CHANGE_EVENT, handler);
    return () => window.removeEventListener(BRAND_LOGO_CHANGE_EVENT, handler);
  }, []);

  return logoId;
}

/** Renders any of the 6 bespoke vector SVG logo designs (#07–#12) or fallback shield. */
export function CyberVerseSvgLogoMark({
  logoId,
  size = 40,
  className = '',
}: {
  logoId: BrandLogoId;
  size?: number;
  className?: string;
}) {
  const s = size;
  switch (logoId) {
    case '07-crimson-sentinel':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <defs>
            <linearGradient id="l7-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1B0A16" />
              <stop offset="100%" stopColor="#090D18" />
            </linearGradient>
            <linearGradient id="l7-rim" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="50%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#l7-bg)" />
          <path d="M32 8L53 20V38L32 56L11 38V20L32 8Z" fill="#11131F" stroke="url(#l7-rim)" strokeWidth="3.2" />
          <path d="M32 15L46 23.5V35.5L32 48L18 35.5V23.5L32 15Z" fill="#1F0F1C" stroke="#E2E8F0" strokeWidth="1.2" opacity="0.7" />
          <path d="M20 31C24.5 25 39.5 25 44 31C39.5 37 24.5 37 20 31Z" fill="#090D18" stroke="#FB7185" strokeWidth="2.2" />
          <circle cx="32" cy="31" r="4.5" fill="#F43F5E" />
          <circle cx="32" cy="31" r="2" fill="#FFF1F2" />
        </svg>
      );

    case '08-vector-pulse':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <defs>
            <linearGradient id="l8-cyan" x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="#070B14" />
          {/* Sleek geometric C */}
          <path
            d="M31 15C20.5 15 13 22.2 13 32C13 41.8 20.5 49 31 49"
            stroke="#F8FAFC"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Interlocking glowing V */}
          <path
            d="M27 19L39 46L52 19"
            stroke="url(#l8-cyan)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="52" cy="19" r="3" fill="#BAE6FD" />
        </svg>
      );

    case '09-cyber-lotus':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <defs>
            <linearGradient id="l9-gold" x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="l9-em" x1="20" y1="14" x2="44" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="#071117" />
          {/* Shield outer ring */}
          <path d="M32 8L52 16V33C52 44.5 43.2 52.2 32 56C20.8 52.2 12 44.5 12 33V16L32 8Z" fill="#0A1A20" stroke="url(#l9-gold)" strokeWidth="2.4" />
          {/* Angkor-inspired geometric lotus petals */}
          <path d="M32 16C37 22 39 29 32 39C25 29 27 22 32 16Z" fill="url(#l9-em)" />
          <path d="M21 25C26 26 30 31 32 39C24 38 19 33 21 25Z" fill="url(#l9-gold)" opacity="0.92" />
          <path d="M43 25C38 26 34 31 32 39C40 38 45 33 43 25Z" fill="url(#l9-gold)" opacity="0.92" />
          <path d="M22 42H42L32 48L22 42Z" fill="#FDE68A" opacity="0.9" />
        </svg>
      );

    case '10-matrix-cube':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <defs>
            <linearGradient id="l10-top" x1="14" y1="10" x2="50" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="l10-right" x1="32" y1="30" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="#061018" />
          {/* Isometric cube */}
          <path d="M32 11L51 22L32 33L13 22L32 11Z" fill="url(#l10-top)" opacity="0.92" />
          <path d="M13 22L32 33V53L13 42V22Z" fill="#064E3B" stroke="#34D399" strokeWidth="1.4" />
          <path d="M51 22L32 33V53L51 42V22Z" fill="url(#l10-right)" opacity="0.88" />
          {/* Inner vault lock core */}
          <path d="M32 23L42 29V40L32 46L22 40V29L32 23Z" fill="#07111C" stroke="#E0F2FE" strokeWidth="2" />
          <circle cx="32" cy="34.5" r="3.2" fill="#34D399" />
        </svg>
      );

    case '11-aurora-crest':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <defs>
            <linearGradient id="l11-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="50%" stopColor="#0B2A38" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
            <linearGradient id="l11-wing1" x1="12" y1="16" x2="52" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="18" fill="url(#l11-bg)" />
          <path
            d="M15 22C22 14 42 14 49 22L32 51L15 22Z"
            fill="url(#l11-wing1)"
            opacity="0.22"
          />
          <path
            d="M16 21L32 48L48 21"
            stroke="url(#l11-wing1)"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M23 19L32 34L41 19"
            stroke="#F8FAFC"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="18" r="2.6" fill="#2DD4BF" />
        </svg>
      );

    case '12-zerotrust-halo':
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <defs>
            <linearGradient id="l12-ring" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="#060B16" />
          <circle cx="32" cy="32" r="22" stroke="url(#l12-ring)" strokeWidth="2.4" strokeDasharray="8 5" />
          <circle cx="32" cy="32" r="14.5" stroke="#38BDF8" strokeWidth="2.2" opacity="0.85" />
          <path d="M32 6V15M32 49V58M6 32H15M49 32H58" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 21L41 32L32 43L23 32L32 21Z" fill="url(#l12-ring)" />
          <path d="M32 26L36.5 32L32 38L27.5 32L32 26Z" fill="#060B16" />
          <circle cx="32" cy="32" r="2.2" fill="#E0F2FE" />
        </svg>
      );
  }
}

/** Main CyberVerse logo honoring whichever of the 12 designs the user selected. */
export function CyberVerseLogo({
  size = 28,
  showWordmark = false,
  className = '',
  logoId,
}: CyberVerseLogoProps) {
  const activeId = useSelectedBrandLogoId();
  const effectiveId = logoId ?? activeId;
  const option = findBrandLogo(effectiveId);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [effectiveId]);

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {option.kind === 'image' && option.imageUrl && !imgError ? (
        <img
          src={option.imageUrl}
          alt={`CyberVerse ${option.name}`}
          referrerPolicy="no-referrer"
          width={size}
          height={size}
          onError={() => setImgError(true)}
          className="shrink-0 rounded-lg border border-sky-400/30 bg-[#070B14] object-cover shadow-[0_0_12px_rgba(56,189,248,0.22)]"
        />
      ) : (
        <CyberVerseSvgLogoMark
          logoId={effectiveId}
          size={size}
          className="rounded-lg shadow-[0_0_10px_rgba(56,189,248,0.22)]"
        />
      )}
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
          Cyber<span className="text-sky-400">Verse</span>
        </span>
      )}
    </span>
  );
}

/** High-resolution brand emblem for landing hero, headers, and logo studio previews. */
export function CyberVerseBrandEmblem({
  size = 44,
  className = '',
  logoId,
}: {
  size?: number;
  className?: string;
  logoId?: BrandLogoId;
}) {
  const activeId = useSelectedBrandLogoId();
  const effectiveId = logoId ?? activeId;
  const option = findBrandLogo(effectiveId);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [effectiveId]);

  if (option.kind === 'image' && option.imageUrl && !imgError) {
    return (
      <img
        src={option.imageUrl}
        alt={`CyberVerse ${option.name}`}
        referrerPolicy="no-referrer"
        width={size}
        height={size}
        onError={() => setImgError(true)}
        className={`shrink-0 rounded-xl border border-sky-500/35 bg-[#070B14] object-cover shadow-[0_0_24px_rgba(56,189,248,0.18)] ${className}`}
      />
    );
  }

  return (
    <CyberVerseSvgLogoMark
      logoId={effectiveId}
      size={size}
      className={`rounded-xl border border-sky-500/35 bg-[#070B14] shadow-[0_0_24px_rgba(56,189,248,0.18)] ${className}`}
    />
  );
}
