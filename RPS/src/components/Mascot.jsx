import React from 'react';

/**
 * 2D version of the helper bot (used in the nav, speech bubbles and as the
 * fallback when WebGL is unavailable). The 3D version lives in src/three/Mascot3D.jsx
 * and shares the same colours and personality.
 */
const FACES = {
  happy: (
    <>
      <ellipse cx="42" cy="56" rx="5" ry="6.5" fill="#eafffb" />
      <ellipse cx="78" cy="56" rx="5" ry="6.5" fill="#eafffb" />
      <path d="M48 70q12 12 24 0" stroke="#eafffb" strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  excited: (
    <>
      <path d="M35 58q7-12 14 0M71 58q7-12 14 0" stroke="#eafffb" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M46 68h28a14 14 0 0 1-28 0z" fill="#eafffb" />
      <path d="M54 80q6-5 12 0" stroke="#ff5d73" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  thinking: (
    <>
      <ellipse cx="42" cy="58" rx="4" ry="3" fill="#eafffb" />
      <ellipse cx="78" cy="55" rx="5.5" ry="7" fill="#eafffb" />
      <path d="M50 74h16" stroke="#eafffb" strokeWidth="5" strokeLinecap="round" />
      <path d="M68 44l12-3" stroke="#eafffb" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  sad: (
    <>
      <ellipse cx="42" cy="58" rx="5" ry="6" fill="#eafffb" />
      <ellipse cx="78" cy="58" rx="5" ry="6" fill="#eafffb" />
      <path d="M48 77q12-11 24 0" stroke="#eafffb" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M33 47l14 4M87 47l-14 4" stroke="#eafffb" strokeWidth="4" strokeLinecap="round" />
    </>
  )
};

export default function Mascot({ mood = 'happy', size = 96, className = '', bob = false, title }) {
  return (
    <svg
      viewBox="0 0 120 140"
      width={size}
      height={(size * 140) / 120}
      className={`shrink-0 ${bob ? 'drift' : ''} ${className}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <g strokeLinejoin="round" strokeLinecap="round">
        {/* antenna */}
        <path d="M60 24V10" stroke="#1b2559" strokeWidth="9" />
        <path d="M60 24V10" stroke="#8a93c7" strokeWidth="3" />
        <circle cx="60" cy="8" r="8" fill="#ffc93c" stroke="#1b2559" strokeWidth="4" />
        {/* arms */}
        <rect x="6" y="94" width="20" height="14" rx="7" fill="#ff5d73" stroke="#1b2559" strokeWidth="4" />
        <rect x="94" y="94" width="20" height="14" rx="7" fill="#ff5d73" stroke="#1b2559" strokeWidth="4" />
        {/* body */}
        <rect x="28" y="88" width="64" height="38" rx="16" fill="#1fc8b0" stroke="#1b2559" strokeWidth="4" />
        <circle cx="60" cy="106" r="9" fill="#ffc93c" stroke="#1b2559" strokeWidth="3.5" />
        {/* ears */}
        <rect x="6" y="46" width="12" height="22" rx="6" fill="#ff5d73" stroke="#1b2559" strokeWidth="4" />
        <rect x="102" y="46" width="12" height="22" rx="6" fill="#ff5d73" stroke="#1b2559" strokeWidth="4" />
        {/* head */}
        <rect x="14" y="24" width="92" height="70" rx="28" fill="#2fd9c0" stroke="#1b2559" strokeWidth="4" />
        <rect x="26" y="36" width="68" height="46" rx="18" fill="#16204f" />
        <path d="M32 44q4-4 12-4" stroke="#ffffff" strokeOpacity=".25" strokeWidth="4" fill="none" />
        <circle cx="34" cy="70" r="5" fill="#ff5d73" fillOpacity=".55" />
        <circle cx="86" cy="70" r="5" fill="#ff5d73" fillOpacity=".55" />
        {FACES[mood] || FACES.happy}
      </g>
    </svg>
  );
}
