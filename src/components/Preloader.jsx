import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function Preloader({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      setVisible(false);
      onComplete?.();
      return undefined;
    }

    const MIN_DURATION_MS = 1600;
    const HOLD_AT_100_MS = 140;
    const startedAt = performance.now();
    let rafId = 0;
    let doneTimeout = 0;

    const tick = (now) => {
      const elapsed = now - startedAt;
      const t = Math.min(1, Math.max(0, elapsed / MIN_DURATION_MS));
      // Smooth non-linear progress curve over >= 1.6s so rotating rings remain visible
      const eased = 1 - Math.pow(1 - t, 1.65);
      const nextPct = t >= 1 ? 100 : Math.min(99, Math.round(eased * 100));
      setProgress(nextPct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        doneTimeout = window.setTimeout(() => {
          setVisible(false);
          onComplete?.();
        }, HOLD_AT_100_MS);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (doneTimeout) window.clearTimeout(doneTimeout);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] } }}
          className="fixed inset-0 z-[999] bg-black flex flex-col items-center justify-between px-6 py-10 pointer-events-auto"
          aria-label="Загрузка Omega Vision"
        >
          <div className="pt-4 h-9" />

          <div className="relative flex items-center justify-center w-36 h-36">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-full border border-white/10"
              style={{
                borderTopColor: '#BF56FF',
                borderRightColor: '#2400FF',
              }}
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-3 rounded-full border border-white/10"
              style={{
                borderBottomColor: '#E300C6',
              }}
            />
            <span className="font-mono text-xs tracking-[0.2em] uppercase text-white/70">
              86″ 4K
            </span>
          </div>

          <div className="w-full max-w-md flex items-center justify-between text-xs uppercase tracking-[0.18em] text-[#828282] font-mono">
            <span>Xperience загружается ...</span>
            <span className="text-[#F9F9F9] tabular-nums text-sm font-semibold">{progress}%</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
