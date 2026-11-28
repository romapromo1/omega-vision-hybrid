import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, X, Building2 } from 'lucide-react';
import MediaSlot from '../components/MediaSlot';
import BriefSection from '../components/BriefSection';
import {
  MAGNIT_CITIES,
  MALL_PROJECTS,
  PADEL_CLUBS,
  PADEL_METRICS,
} from '../data/omegaHybridData';

export default function IndoorPage({ onNavigate, onPlayReel }) {
  const [clubsDrawerOpen, setClubsDrawerOpen] = useState(false);
  const [citiesExpanded, setCitiesExpanded] = useState(false);

  return (
    <div className="relative z-10 w-full pt-28 pb-12">
      {/* Hero — World B (strictly separated from event rentals) */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-10 md:py-16">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
          O INDOOR · СОБСТВЕННАЯ РЕКЛАМНАЯ СЕТЬ
        </div>
        <h1 className="mt-3 font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase leading-[0.96] text-white wrap-balance">
          Indoor-эфир <span className="clipped-violet-blue">в точках трафика</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F9F9F9]/80">
          Выделенное рекламное крыло Omega Vision: действующая сеть 86″ 4K экранов в премиальных падел-клубах Москвы, пилот в гипермаркете «Магнит» (СПб) и спецпроекты в крупнейших ТЦ.
        </p>
      </section>

      {/* BLOCK 1: MOSCOW PADEL NETWORK */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-8">
        <div className="glass-panel rounded-[1.5rem] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#BF56FF]">
                МОСКВА · ДЕЙСТВУЮЩАЯ СЕТЬ
              </span>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold uppercase text-white">
                Падел-индор Москвы
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F9F9F9]/80 max-w-xl">
                Прямой доступ к платёжеспособной lifestyle-аудитории: предприниматели, руководители и топ-специалисты регулярно проводят в клубе по 1,5–2 часа до и после матчей.
              </p>

              {/* Verified Padel Metrics */}
              <div className="mt-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PADEL_METRICS.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-white/10 bg-black/40 p-3.5"
                  >
                    <div className="font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums">
                      {m.value}
                    </div>
                    <div className="mt-0.5 text-xs text-[#828282]">{m.label}</div>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setClubsDrawerOpen(true)}
                  className="btn-press inline-flex items-center gap-2 rounded-full border border-[#BF56FF] bg-[#BF56FF]/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#BF56FF]/25"
                >
                  <MapPin className="h-4 w-4 text-[#BF56FF]" />
                  Список всех 10 клубов и адреса
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('brief')}
                  className="btn-press rounded-full border border-white/25 bg-white/5 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
                >
                  Забронировать эфир
                </button>
              </div>
            </div>

            <MediaSlot
              image="./media/padel-lunda-wide.jpg"
              alt="VisionBox в падел-клубе Lunda Padel"
              badge="PADEL NETWORK · REEL"
              duration="0:52"
              aspectClass="aspect-[16/11]"
              onPlay={() =>
                onPlayReel({
                  title: 'Падел-индор Москвы — 10 клубов, 89 кортов',
                  subtitle: 'Размещение Яндекс, МегаФон, Самокат, Lacoste в эфире VisionBox 86″.',
                  image: './media/padel-lunda-wide.jpg',
                  duration: '0:52',
                })
              }
            />
          </div>
        </div>
      </section>

      {/* BLOCK 2: MAGNIT RETAIL PILOT (SPb) & ROADMAP */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-8">
        <div className="glass-panel rounded-[1.5rem] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 items-center">
            <MediaSlot
              image="./media/magnit-extra-entrance.jpg"
              alt="Пилот VisionBox в гипермаркете Магнит Санкт-Петербург"
              badge="MAGNIT SPB · PILOT"
              duration="0:50"
              aspectClass="aspect-[16/11]"
              onPlay={() =>
                onPlayReel({
                  title: 'Пилот в гипермаркете «Магнит» (Санкт-Петербург)',
                  subtitle: 'Концепция Retail Advantage: путь от 3D-объёма у входа до полки с товаром.',
                  image: './media/magnit-extra-entrance.jpg',
                  duration: '0:50',
                })
              }
            />

            <div>
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#BF56FF]">
                RETAIL ADVANTAGE · ПИЛОТ САНКТ-ПЕТЕРБУРГ
              </span>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold uppercase text-white">
                Гипермаркет «Магнит»
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F9F9F9]/80">
                Этап 01: действующий пилот 1 VisionBox в гипермаркете «Магнит» в Санкт-Петербурге. Покупатель уже находится в торговом зале: увидел 3D-объём → вовлёкся → получил промо → забрал товар с полки.
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="font-display text-xl font-extrabold text-white tabular-nums">1</div>
                  <div className="text-[11px] text-[#828282]">пилот СПб</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="font-display text-xl font-extrabold text-white tabular-nums">250+</div>
                  <div className="text-[11px] text-[#828282]">точек roadmap</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="font-display text-xl font-extrabold text-white tabular-nums">18</div>
                  <div className="text-[11px] text-[#828282]">городов РФ</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="font-display text-xl font-extrabold text-[#BF56FF] tabular-nums">1 млн+</div>
                  <div className="text-[11px] text-[#828282]">контактов/день</div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCitiesExpanded((v) => !v)}
                  className="btn-press rounded-full border border-white/25 bg-white/5 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-white hover:border-[#BF56FF]"
                >
                  {citiesExpanded ? 'Скрыть 18 городов roadmap' : 'Показать 18 городов roadmap'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('brief')}
                  className="btn-press rounded-full border border-white/25 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
                >
                  Спецусловия первого бренда
                </button>
              </div>

              {citiesExpanded && (
                <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-black/50 p-4">
                  {MAGNIT_CITIES.map((city) => (
                    <span
                      key={city}
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#F9F9F9]/85"
                    >
                      {city}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BLOCK 3: MOSCOW MALL SPECIAL PROJECTS */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-12">
        <div className="pb-6">
          <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#828282]">
            ТОРГОВЫЕ ЦЕНТРЫ МОСКВЫ
          </div>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold uppercase text-white">
            Спецпроекты в ТЦ
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MALL_PROJECTS.map((mall) => (
            <div key={mall.name} className="glass-panel rounded-2xl p-4">
              <MediaSlot
                image={mall.image}
                alt={mall.name}
                badge="ТЦ СПЕЦПРОЕКТ"
                duration="0:35"
                aspectClass="aspect-[4/3]"
                compact
                onPlay={() =>
                  onPlayReel({
                    title: `${mall.name} — ${mall.role}`,
                    subtitle: mall.metric,
                    image: mall.image,
                    duration: '0:35',
                  })
                }
              />
              <div className="mt-3.5">
                <div className="flex items-center gap-2 text-white font-display text-sm font-bold uppercase">
                  <Building2 className="h-3.5 w-3.5 text-[#BF56FF]" />
                  {mall.name}
                </div>
                <div className="mt-1 text-xs font-medium text-[#BF56FF]">{mall.role}</div>
                <p className="mt-1 text-xs text-[#828282]">{mall.metric}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <BriefSection onOpenWizard={() => onNavigate('brief')} />

      {/* Progressive Disclosure Drawer: Full 10 Padel Clubs Directory */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {clubsDrawerOpen && (
              <div className="fixed inset-0 z-[1100] flex justify-end">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setClubsDrawerOpen(false)}
                  className="absolute inset-0 bg-black/75 backdrop-blur-sm"
                />
                <motion.aside
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className="relative z-10 m-2 sm:m-4 flex h-[calc(100svh-1rem)] sm:h-[calc(100svh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#181818]"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-white/10 p-6">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#BF56FF]">
                        5 СЕТЕЙ · 10 ЛОКАЦИЙ · 89 КОРТОВ
                      </div>
                      <h3 className="mt-1 font-display text-xl font-bold uppercase text-white">
                        Падел-клубы Москвы
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setClubsDrawerOpen(false)}
                      aria-label="Закрыть список клубов"
                      className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white hover:border-[#BF56FF]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-3">
                    {PADEL_CLUBS.map((club) => (
                      <div
                        key={club.name}
                        className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/40 p-3"
                      >
                        <img
                          src={club.image}
                          alt={club.name}
                          className="h-16 w-16 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm font-bold text-white truncate">
                            {club.name}
                          </div>
                          <div className="text-xs text-[#828282] truncate">{club.address}</div>
                          <div className="mt-1 flex flex-wrap gap-2 font-mono text-[10px] text-[#BF56FF] tabular-nums">
                            <span>{club.courts} кортов</span>
                            <span className="text-white/25">·</span>
                            <span>{club.traffic}</span>
                            <span className="text-white/25">·</span>
                            <span className="text-white/75">{club.screens}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
