import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowUpRight } from 'lucide-react';
import MediaSlot from './MediaSlot';

export default function CaseModal({ item, onClose, onPlayReel, onGoBrief }) {
  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-[960] flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={item.client}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          {/* Signature Hybrid Xperience .big-video-card Glass Modal */}
          <motion.article
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
            className="glass-modal relative z-10 grid w-full max-w-4xl grid-cols-1 md:grid-cols-[19rem_1fr] gap-6 overflow-hidden rounded-[1.25rem] p-5 sm:p-6 shadow-2xl max-h-[90svh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть карточку проекта"
              className="btn-press absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white hover:border-[#BF56FF]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Left 9:16 Video Placeholder Card */}
            <MediaSlot
              image={item.image}
              alt={item.client}
              badge={`КЕЙС ${item.index} · REEL`}
              duration={item.reelDuration}
              aspectClass="aspect-[9/16] max-h-[60svh] mx-auto w-full"
              onPlay={() =>
                onPlayReel?.({
                  title: `${item.client} — ${item.format}`,
                  subtitle: item.short,
                  image: item.image,
                  video: item.video,
                  duration: item.reelDuration,
                })
              }
            />

            {/* Right Case Breakdown */}
            <div className="flex flex-col justify-between gap-5 pr-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#BF56FF]">
                  <span>{item.category}</span>
                  <span className="text-white/25">/</span>
                  <span className="text-white/70">{item.format}</span>
                </div>

                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold uppercase text-white wrap-balance">
                  {item.client}
                </h3>

                <div className="mt-4 inline-flex items-baseline gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5">
                  <span className="font-display text-2xl font-extrabold text-[#BF56FF] tabular-nums">
                    {item.metric}
                  </span>
                  <span className="text-xs text-[#F9F9F9]/80">{item.metricLabel}</span>
                </div>

                <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#F9F9F9]/85">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282]">
                      Задача
                    </div>
                    <p className="mt-0.5">{item.challenge}</p>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282]">
                      Решение Omega Vision
                    </div>
                    <p className="mt-0.5">{item.solution}</p>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282]">
                      Результат
                    </div>
                    <p className="mt-0.5 text-white font-medium">{item.result}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoBrief?.();
                  }}
                  className="btn-press inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
                >
                  Повторить под наш бренд
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.article>
        </div>
      )}
    </AnimatePresence>
  );
}
