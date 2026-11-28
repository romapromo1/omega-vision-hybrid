import React from 'react';
import { Play } from 'lucide-react';

/**
 * Reusable media slot with Play-icon video placeholder overlay.
 * Satisfies: "если где нет материалов, ставь заглушки с значком плэй".
 * Renders real photography as poster/backdrop when available, or a sleek dark
 * studio gradient frame when no asset exists, always topped with a crisp Play trigger.
 */
export default function MediaSlot({
  image,
  alt = 'Omega Vision Video Reel',
  badge = 'VIDEO REEL · 4K 9:16',
  duration = '0:45',
  aspectClass = 'aspect-[9/16]',
  onPlay,
  compact = false,
  className = '',
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-xl border border-white/15 bg-[#0C0C10] ${aspectClass} ${className}`}
    >
      {image ? (
        <img
          src={image}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover opacity-80 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgba(227, 0, 198, 0.25), transparent 55%), radial-gradient(circle at 75% 75%, rgba(36, 0, 255, 0.28), transparent 55%), #0D0D12',
          }}
        />
      )}

      {/* Subtle architectural vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.12) 45%, rgba(0,0,0,0.68) 100%)',
        }}
      />

      {/* Top badge */}
      {!compact && badge && (
        <div className="pointer-events-none absolute left-3 top-3 right-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">
            {badge}
          </span>
          {duration && (
            <span className="rounded-full border border-white/10 bg-black/55 px-2 py-0.5 font-mono text-[10px] tabular-nums text-white/75 backdrop-blur-md">
              {duration}
            </span>
          )}
        </div>
      )}

      {/* Center Play Button Placeholder */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPlay?.();
        }}
        aria-label={`Воспроизвести видео-заглушку: ${alt}`}
        className="btn-press absolute inset-0 flex items-center justify-center focus-visible:outline-none"
      >
        <span
          className={`flex items-center justify-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] transition-all duration-300 group-hover:scale-110 group-hover:border-[#BF56FF] group-hover:bg-[#BF56FF]/25 ${
            compact ? 'h-11 w-11' : 'h-16 w-16'
          }`}
        >
          <Play
            className={`${compact ? 'h-4 w-4' : 'h-6 w-6'} translate-x-[1px] fill-white text-white`}
          />
        </span>
      </button>
    </div>
  );
}
