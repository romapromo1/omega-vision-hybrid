import React from 'react';

/**
 * Bespoke Omega Vision portal doorway emblem with cast perspective light beam
 * and silhouette visitor — inspired by the Hybrid Xperience doorway motif.
 */
export default function OmegaDoorwaySVG({ variant = 'purple', className = 'w-28 h-24' }) {
  const isYellow = variant === 'yellow';
  const gradId = isYellow ? 'omegaDoorYellow' : 'omegaDoorPurple';

  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="65" y1="12" x2="150" y2="128" gradientUnits="userSpaceOnUse">
          {isYellow ? (
            <>
              <stop offset="0%" stopColor="#FFFF00" />
              <stop offset="100%" stopColor="#D6FF00" stopOpacity="0.85" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#2400FF" />
              <stop offset="55%" stopColor="#7E06BD" />
              <stop offset="100%" stopColor="#E300C6" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Perspective floor light cast from portal */}
      <polygon
        points="82,102 152,102 110,134 14,134"
        fill={`url(#${gradId})`}
        opacity="0.72"
      />

      {/* Portal frame (architectural VisionBox / Omega monolith) */}
      <path
        d="M84 14H150V102H132V42C132 33 125 27 117 27C109 27 102 33 102 42V102H84V14Z"
        fill={`url(#${gradId})`}
      />

      {/* Inner bright doorway glow */}
      <path
        d="M104 44C104 36 110 30 117 30C124 30 130 36 130 44V102H104V44Z"
        fill={isYellow ? '#181818' : '#080510'}
        opacity="0.75"
      />

      {/* Minimalist visitor silhouette standing before the portal */}
      <circle
        cx="72"
        cy="66"
        r="11"
        stroke={isYellow ? '#FFFF00' : '#BF56FF'}
        strokeWidth="2.2"
      />
      <path
        d="M66 78L62 118M78 78L82 118M64 88L72 78L80 88M62 104H82"
        stroke={isYellow ? '#FFFF00' : '#BF56FF'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
