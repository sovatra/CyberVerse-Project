import { useState } from 'react';
import logoImgUrl from '../assets/images/cyberverse_emblem_v2_1797910141157.jpg';

interface CyberVerseLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

/** Crisp V-core Hex-Orb Shield emblem matching the upgraded CyberVerse brand identity. */
export function CyberVerseLogo({
  size = 28,
  showWordmark = false,
  className = '',
}: CyberVerseLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_0_8px_rgba(56,189,248,0.28)]"
      >
        <defs>
          <linearGradient id="cv-hex-frame" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id="cv-cyan-glow" x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="cv-v-core" x1="20" y1="16" x2="44" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
        </defs>
        {/* Outer metallic hexagonal shield */}
        <path
          d="M32 6L54 18.7V45.3L32 58L10 45.3V18.7L32 6Z"
          fill="#09101D"
          stroke="url(#cv-hex-frame)"
          strokeWidth="3.2"
          strokeLinejoin="miter"
        />
        {/* Inner glowing cyan hexagon */}
        <path
          d="M32 12.5L48.5 22V42L32 51.5L15.5 42V22L32 12.5Z"
          fill="#0B223D"
          stroke="url(#cv-cyan-glow)"
          strokeWidth="2.6"
          strokeLinejoin="miter"
        />
        {/* Back arc of orbital ring */}
        <path
          d="M11 36C7 29.5 16 19.5 31 15C44.5 11 55 14 57 20"
          stroke="#38BDF8"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Bold ice-white V core */}
        <path
          d="M21 21H27.2L32 36.2L36.8 21H43L34.7 45H29.3L21 21Z"
          fill="url(#cv-v-core)"
        />
        {/* Front sweeping orbital ring */}
        <path
          d="M8.5 39.5C13.5 48.5 31 45.5 46.5 33.5C54 27.6 58 21.5 55.5 17.5"
          stroke="#38BDF8"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M10.5 41.2C16.5 48 32 45 46.2 33.8"
          stroke="#E0F2FE"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
          Cyber<span className="text-sky-400">Verse</span>
        </span>
      )}
    </span>
  );
}

/** High-resolution generated Hex-Orb V-Core Shield emblem with seamless inline SVG fallback. */
export function CyberVerseBrandEmblem({
  size = 44,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-xl border border-sky-500/35 bg-[#09101D] shadow-[0_0_24px_rgba(56,189,248,0.18)] ${className}`}
      >
        <CyberVerseLogo size={Math.round(size * 0.78)} />
      </div>
    );
  }

  return (
    <img
      src={logoImgUrl}
      alt="CyberVerse Shield V-Core emblem"
      referrerPolicy="no-referrer"
      width={size}
      height={size}
      onError={() => setImgError(true)}
      className={`shrink-0 rounded-xl border border-sky-500/35 bg-[#09101D] object-cover shadow-[0_0_24px_rgba(56,189,248,0.18)] ${className}`}
    />
  );
}
