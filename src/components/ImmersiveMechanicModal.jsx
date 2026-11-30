import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getMechanicById } from '../data/visionMechanics';
import YandexSavesExperience from './YandexSavesExperience';
import AmbientInteractiveStage from './AmbientInteractiveStage';

export default function ImmersiveMechanicModal({
  mechanicId,
  autoStartAfterZoom = false,
  onPrev,
  onNext,
  onClose,
}) {
  const [entered, setEntered] = useState(false);

  const mechanic = getMechanicById(mechanicId);

  // Trigger smooth zoom-in animation on open (Holobox scales beyond viewport frame boundaries)
  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    document.body.dataset.immersiveOpen = 'true';
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);

    return () => {
      cancelAnimationFrame(id);
      delete document.body.dataset.immersiveOpen;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  const isLightTheme = mechanic.theme === 'light';

  return (
    <div
      className={`fixed inset-0 z-[700] flex items-center justify-center bg-black/95 transition-opacity duration-[420ms] ease-out ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Интерактивная механика: ${mechanic.title}`}
    >
      {/* Active 9:16 Full-Height / Full-Width Holobox Interior Stage */}
      <div className="relative flex h-full w-full items-center justify-center">
        <div
          className={`relative aspect-[9/16] w-[min(100vw,calc(100svh*9/16))] h-[min(100svh,calc(100vw*16/9))] overflow-hidden shadow-[0_0_90px_rgba(0,0,0,0.92)] ${
            isLightTheme ? 'ring-1 ring-[#716CFF]/25' : 'ring-1 ring-[#BF56FF]/25'
          }`}
        >
          {mechanicId === 'yandex-saves' ? (
            <YandexSavesExperience autoStartAfterZoom={autoStartAfterZoom} />
          ) : (
            <AmbientInteractiveStage mode={mechanicId} />
          )}
        </div>

        {/* Top-Right Exit Button in Outer Corner: Dark Graphite Liquid Glass matching main site cards */}
        <button
          type="button"
          onClick={onClose}
          className="btn-press fixed top-3 right-3 sm:top-5 sm:right-5 z-[750] flex items-center gap-1.5 rounded-full border border-white/22 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F9F9F9] hover:border-white/45 hover:text-white"
          style={{
            background: 'linear-gradient(135deg, rgba(50, 52, 62, 0.74), rgba(30, 32, 40, 0.64))',
            backdropFilter: 'blur(26px) saturate(160%)',
            WebkitBackdropFilter: 'blur(26px) saturate(160%)',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 10px 28px rgba(0, 0, 0, 0.45)',
          }}
        >
          <X className="h-3.5 w-3.5" />
          <span>Назад на сайт</span>
        </button>

        {/* Outer Wing Arrows Outside 9:16 Stage on Desktop */}
        <div className="hidden md:block fixed left-[max(1.5rem,calc(50%-min(50vw,calc(100svh*9/32))-4rem))] top-1/2 -translate-y-1/2 z-[740]">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Предыдущая механика"
            className={`btn-press flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border backdrop-blur-xl shadow-lg transition-colors ${
              isLightTheme
                ? 'border-[#080245]/20 bg-white/80 text-[#080245] hover:bg-[#DDFF68] hover:border-[#080245]'
                : 'border-white/20 bg-black/60 text-white hover:bg-[#BF56FF]/30 hover:border-[#BF56FF]'
            }`}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>

        <div className="hidden md:block fixed right-[max(1.5rem,calc(50%-min(50vw,calc(100svh*9/32))-4rem))] top-1/2 -translate-y-1/2 z-[740]">
          <button
            type="button"
            onClick={onNext}
            aria-label="Следующая механика"
            className={`btn-press flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border backdrop-blur-xl shadow-lg transition-colors ${
              isLightTheme
                ? 'border-[#080245]/20 bg-white/80 text-[#080245] hover:bg-[#DDFF68] hover:border-[#080245]'
                : 'border-white/20 bg-black/60 text-white hover:bg-[#BF56FF]/30 hover:border-[#BF56FF]'
            }`}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
