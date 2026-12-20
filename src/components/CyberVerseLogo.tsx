import { useState } from 'react';
import logoImgUrl from '../assets/images/cyberverse_hex_logo_1797758649670.jpg';

interface CyberVerseLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

/** Crisp geometric Hex-Orb Shield emblem matching the CyberVerse brand identity. */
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
        className="shrink-0"
      >
        <path
          d="M32 7L54 19.7V44.3L32 57L10 44.3V19.7L32 7Z"
          stroke="#E2E8F0"
          strokeWidth="4.2"
          strokeLinejoin="miter"
        />
        <path
          d="M9.5 41.5C15 50 32.5 45.5 46.5 32.5C53 26.5 55.5 19 52 15.5C47.5 11.2 36.2 15.8 25.5 26"
          stroke="#38BDF8"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M18.5 33.5C23.5 27 30.8 21.6 37.5 18.8"
          stroke="#38BDF8"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.72"
        />
        <circle cx="32" cy="32" r="5.6" fill="#F8FAFC" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
          Cyber<span className="text-sky-400">Verse</span>
        </span>
      )}
    </span>
  );
}

/** High-resolution generated Hex-Orb Shield emblem with seamless inline SVG fallback. */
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
        className={`flex shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-[#0B1120] ${className}`}
      >
        <CyberVerseLogo size={Math.round(size * 0.7)} />
      </div>
    );
  }

  return (
    <img
      src={logoImgUrl}
      alt="CyberVerse Hex-Orb Shield emblem"
      referrerPolicy="no-referrer"
      width={size}
      height={size}
      onError={() => setImgError(true)}
      className={`shrink-0 rounded-lg border border-sky-500/30 bg-[#0B1120] object-cover ${className}`}
    />
  );
}
