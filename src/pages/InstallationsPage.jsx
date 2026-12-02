import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import VisionBox3DStage from '../components/VisionBox3DStage';
import MediaSlot from '../components/MediaSlot';
import BriefSection from '../components/BriefSection';
import {
  VISIONBOX_SENSORS,
  VISIONBOX_SPECS,
  WORKS_COLLECTION,
} from '../data/omegaHybridData';

export default function InstallationsPage({ onNavigate, onPlayReel, onSelectCase }) {
  const [specsDrawerOpen, setSpecsDrawerOpen] = useState(false);
  const [activeSensor, setActiveSensor] = useState(VISIONBOX_SENSORS[0].id);

  const eventWorks = WORKS_COLLECTION.filter((w) => w.category !== 'Indoor-сеть');

  return (
    <div className="relative z-10 w-full pt-28 pb-12">
      {/* Hero */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-10 md:py-16">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
          O EXPERIENCE · ТЕХНОЛОГИЯ & ИНТЕРАКТИВ
        </div>
        <h1 className="mt-3 font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase leading-[0.96] text-white wrap-balance">
          VisionBox <span className="clipped-violet-blue">86″ 4K</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F9F9F9]/80">
          Вертикальный голографический 3D-экран 9:16 высотой 2,2 м. Создаёт оптическую иллюзию реального объёма без очков и работает на локальной RTX 5090.
        </p>

        {/* Main 3D Stage + Sensors Grid */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 items-start">
          <VisionBox3DStage />

          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white">
                Сенсорика и начинка
              </h2>
              <button
                type="button"
                onClick={() => setSpecsDrawerOpen(true)}
                className="btn-press inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-white hover:border-[#BF56FF]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#BF56FF]" />
                Паспорт площадки
              </button>
            </div>

            <div className="space-y-2.5">
              {VISIONBOX_SENSORS.map((sensor) => {
                const isOpen = activeSensor === sensor.id;
                return (
                  <div
                    key={sensor.id}
                    className={`glass-panel rounded-xl transition-colors ${
                      isOpen ? 'border-[#BF56FF]/70 bg-white/[0.08]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveSensor(isOpen ? null : sensor.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <div>
                        <div className="font-display text-sm sm:text-base font-bold uppercase text-white">
                          {sensor.title}
                        </div>
                        <div className="mt-0.5 text-xs text-[#828282]">{sensor.short}</div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#BF56FF] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-white/10 px-5 pb-4 pt-3 text-sm leading-relaxed text-[#F9F9F9]/85">
                        {sensor.detail}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Mechanics Showcase */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#828282]">
              КАТАЛОГ ИНТЕРАКТИВНЫХ МЕХАНИК
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold uppercase text-white">
              Инсталляции для ивентов
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('brief')}
            className="btn-press rounded-full border border-white/25 bg-white/5 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
          >
            Подобрать механику →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {eventWorks.map((item) => (
            <article
              key={item.id}
              onClick={() => onSelectCase(item)}
              className="glass-panel group rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#BF56FF]/60"
            >
              <MediaSlot
                image={item.image}
                alt={item.client}
                badge={`${item.index} · ${item.category}`}
                duration={item.reelDuration}
                aspectClass="aspect-[16/10]"
                onPlay={() =>
                  onPlayReel({
                    title: `${item.client} — ${item.format}`,
                    subtitle: item.short,
                    image: item.image,
                    video: item.video,
                    duration: item.reelDuration,
                  })
                }
              />
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold uppercase text-white">
                    {item.client}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#828282]">{item.short}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[#BF56FF]/40 bg-[#BF56FF]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#BF56FF] tabular-nums">
                  {item.metric}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <BriefSection onOpenWizard={() => onNavigate('brief')} />

      {/* Technical Specs Slide-Out Drawer (Progressive Disclosure) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {specsDrawerOpen && (
              <div className="fixed inset-0 z-[1100] flex justify-end">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSpecsDrawerOpen(false)}
                  className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                />
                <motion.aside
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className="relative z-10 m-2 sm:m-4 flex h-[calc(100svh-1rem)] sm:h-[calc(100svh-2rem)] w-full max-w-lg flex-col justify-between overflow-y-auto rounded-3xl border border-white/15 bg-[#181818] p-6 sm:p-8"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#BF56FF]">
                          ТЕХНИЧЕСКИЙ ПАСПОРТ
                        </div>
                        <h3 className="mt-1 font-display text-xl font-bold uppercase text-white">
                          Требования к площадке
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSpecsDrawerOpen(false)}
                        aria-label="Закрыть паспорт"
                        className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white hover:border-[#BF56FF]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <dl className="mt-6 space-y-4">
                      {VISIONBOX_SPECS.map((row) => (
                        <div key={row.label} className="border-b border-white/10 pb-3">
                          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#828282]">
                            {row.label}
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-white">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSpecsDrawerOpen(false);
                      onNavigate('brief');
                    }}
                    className="btn-press mt-6 w-full rounded-full border border-white/30 bg-white/10 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
                  >
                    Рассчитать аренду VisionBox
                  </button>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
