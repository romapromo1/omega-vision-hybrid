import React, { useId } from 'react';

// Official Omega Vision logo letters: "O" (head) + "V" (torso)
const LOGO_O_PATH =
  'M164.744 318.976C89.0219 318.976 20.9531 254.532 20.9531 163.908C20.9531 68.8531 91.8414 5.21484 171.994 5.21484C248.923 5.21484 319.409 70.4642 319.409 159.075C319.409 252.115 254.16 318.976 164.744 318.976ZM75.3276 111.547C75.3276 213.046 132.119 298.434 196.966 298.434C236.84 298.434 262.215 264.601 262.215 216.268C262.215 108.728 208.243 25.3536 146.619 25.3536C103.119 25.3536 75.3276 57.5755 75.3276 111.547Z';

const LOGO_V_PATH =
  'M116.985 654.566L54.9774 361.929L28 352.255L28.8053 348.225H107.322L106.516 352.255L77.1231 361.929L131.481 631.994L287.306 361.929L254.288 352.255L255.094 348.225H333.61L332.805 352.255L300.996 361.929L129.065 654.566H116.985Z';

/**
 * Bespoke Omega Vision portal doorway emblem with cast perspective light beam
 * and animated OV character ("O" head + "V" torso in vibrant pink, light-gray curved
 * arms & legs) walking smoothly out of the dark arch along the glowing floor carpet.
 */
export default function OmegaDoorwaySVG({ variant = 'purple', className = 'w-28 h-24' }) {
  const uid = useId().replace(/:/g, '');
  const isYellow = variant === 'yellow';
  const doorGradId = `omegaDoor-${uid}`;
  const figGradId = `omegaFig-${uid}`;
  const limbColor = '#B8BAC4';

  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={doorGradId} x1="65" y1="12" x2="150" y2="128" gradientUnits="userSpaceOnUse">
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
        <linearGradient id={figGradId} x1="0" y1="0" x2="340" y2="660" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5AE0" />
          <stop offset="100%" stopColor="#E300C6" />
        </linearGradient>
      </defs>

      {/* Perspective floor light cast from portal */}
      <polygon
        points="82,102 152,102 110,134 14,134"
        fill={`url(#${doorGradId})`}
        opacity="0.72"
      />

      {/* Portal frame (architectural VisionBox / Omega monolith) */}
      <path
        d="M84 14H150V102H132V42C132 33 125 27 117 27C109 27 102 33 102 42V102H84V14Z"
        fill={`url(#${doorGradId})`}
      />

      {/* Inner dark doorway arch */}
      <path
        d="M104 44C104 36 110 30 117 30C124 30 130 36 130 44V102H104V44Z"
        fill={isYellow ? '#181818' : '#080510'}
        opacity="0.82"
      />

      {/* Animated OV Character walking out of the dark arch toward foreground (all joints pivoted at local 0,0) */}
      <g transform="translate(63.5, 122.5)">
        <g className="ov-portal-walk">
          {/* Soft grounded foot shadow on the light carpet */}
          <ellipse cx="0" cy="0.6" rx="10.5" ry="2.4" fill="#080510" opacity="0.42" />

          <g className="ov-walk-bob">
            {/* Light-gray curved semi-arc arms & longer legs with counter-phase walk swing */}
            <g
              stroke={limbColor}
              strokeWidth="2.15"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity="0.95"
            >
              {/* Left arm pivoted at left shoulder (-5.3, -51.1) */}
              <g transform="translate(-5.3, -51.1)">
                <g className="ov-arm-left">
                  <path d="M0 0 Q -2.7 10.6 -10.0 16.4" />
                </g>
              </g>
              {/* Right arm pivoted at right shoulder (+10.0, -51.1) */}
              <g transform="translate(10.0, -51.1)">
                <g className="ov-arm-right">
                  <path d="M0 0 Q 9.7 6.6 7.0 17.1" />
                </g>
              </g>
              {/* Left leg pivoted at left hip (-1.3, -34.8) — gentle forward-walking curve */}
              <g transform="translate(-1.3, -34.8)">
                <g className="ov-leg-left">
                  <path d="M0 0 Q -4.5 17.5 -1.5 34.8" />
                </g>
              </g>
              {/* Right leg pivoted at right hip (0.4, -34.8) — matching forward-walking curve, 180deg out of phase */}
              <g transform="translate(0.4, -34.8)">
                <g className="ov-leg-right">
                  <path d="M0 0 Q -4.5 17.5 -1.5 34.8" />
                </g>
              </g>
            </g>

            {/* Pink Head ("O" from logo) & Torso ("V" from logo) */}
            <g
              transform="translate(-8.7, -76.0) scale(0.0645)"
              fill={`url(#${figGradId})`}
              stroke={`url(#${figGradId})`}
              strokeWidth="12"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              <path d={LOGO_O_PATH} />
              <path d={LOGO_V_PATH} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
