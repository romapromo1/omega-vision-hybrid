import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, X, Sparkles } from 'lucide-react';

export default function ReelModal({ reel, onClose, onGoBrief }) {
  useEffect(() => {
    if (!reel) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reel, onClose]);

  return (
    <AnimatePresence>
      {reel && (
        <div
          className="fixed inset-0 z-[980] flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={reel.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className="glass-modal relative z-10 max-h-[90svh] w-full max-w-4xl overflow-y-auto rounded-[1.5rem] p-5 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div className="min-w-0">
                <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#BF56FF]">
                  {reel.video
                    ? `ВИДЕО-РОЛИК · HD (${reel.duration || '0:25'})`
                    : `ВИДЕО-ПРЕВЬЮ · ЗАГЛУШКА ПЛЕЕРА (${reel.duration || '0:45'})`}
                </div>
                <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold uppercase text-white">
                  {reel.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть плеер"
                className="btn-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-[#BF56FF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(reel.subtitle || reel.detail) && (
              <div className="mt-4 space-y-3">
                {reel.subtitle && (
                  <p className="text-sm sm:text-base leading-relaxed text-[#F9F9F9]/90">
                    {reel.subtitle}
                  </p>
                )}
                {reel.detail && (
                  <p className="border-t border-white/10 pt-3 text-sm sm:text-base leading-relaxed text-[#F9F9F9]/75">
                    {reel.detail}
                  </p>
                )}
              </div>
            )}

            {/* Real HTML5 Video Player when reel.video is provided, otherwise Simulated Video Stage */}
            {reel.video ? (
              <div className="relative mt-5 flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black">
                <video
                  key={reel.video}
                  src={reel.video}
                  poster={reel.image || undefined}
                  controls
                  autoPlay
                  playsInline
                  loop
                  preload="metadata"
                  className="max-h-[65svh] w-full object-contain bg-black"
                />
              </div>
            ) : (
              <div className="relative mt-5 aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-black">
                {reel.image ? (
                  <img
                    src={reel.image}
                    alt={reel.title}
                    className="h-full w-full object-cover opacity-55"
                  />
                ) : (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 35%, rgba(227,0,198,0.28), transparent 55%), radial-gradient(circle at 70% 65%, rgba(36,0,255,0.3), transparent 55%), #050508',
                    }}
                  />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/40" />

                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-xl">
                    <Play className="h-8 w-8 translate-x-0.5 fill-white text-white" />
                  </div>
                  <div className="mt-4 font-display text-sm sm:text-base uppercase tracking-[0.14em] text-white">
                    Слот под видео-ролик .MP4
                  </div>
                  <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#F9F9F9]/70">
                    В этой ячейке автоматически воспроизводится оригинальный 4K 9:16 шоурил VisionBox. Пока видеофайл не подключён, отображается интерактивная заглушка с реальным кадром проекта.
                  </p>
                </div>

                {/* Faux Progress Scrubber Bar */}
                <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3 font-mono text-[10px] text-white/70">
                  <span>00:00</span>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#E300C6] to-[#2400FF]" />
                  </div>
                  <span>{reel.duration || '0:45'}</span>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono text-xs text-[#828282]">
                VisionBox 86″ 4K · RTX 5090 · 60 FPS
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoBrief?.();
                }}
                className="btn-press inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Запросить концепт под задачу
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
