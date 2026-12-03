import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Play } from 'lucide-react';
import BriefSection from '../components/BriefSection';
import OmegaDoorwaySVG from '../components/OmegaDoorwaySVG';
import { ABOUT_SERVICES, PROCESS_STEPS } from '../data/omegaHybridData';

gsap.registerPlugin(ScrollTrigger);

const SERVICE_IMAGES = [
  './media/projects/visionbox-showroom-hero.jpg',
  './media/event-wheel-of-fortune.jpg',
  './media/event-ai-ambassador.jpg',
  './media/visionbox-auto-configurator.jpg',
  './media/padel-lunda-wide.jpg',
];

const DEPARTMENTS = [
  { name: 'Дизайн & Art', tags: ['3D Концепты', 'Типографика', 'Фирстиль'] },
  { name: '3D & Motion', tags: ['UE5 / Blender', 'Голограммы', '4K 9:16'] },
  { name: 'Код & CV', tags: ['MediaPipe', 'WebSocket', 'LLM Аватары'] },
  { name: 'Инженерия', tags: ['VisionBox 86″', 'RTX 5090', 'Монтаж 24/7'] },
];

export default function AboutPage({ onNavigate, onPlayReel }) {
  const rootRef = useRef(null);
  const [flippedNum, setFlippedNum] = useState(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const steps = gsap.utils.toArray('.process-step-row');
      if (steps.length) {
        gsap.fromTo(
          steps,
          { opacity: 0.2 },
          {
            opacity: 1,
            stagger: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: '.process-pyramid',
              start: 'top 75%',
              end: 'bottom 70%',
              scrub: true,
            },
          }
        );
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative z-10 w-full pt-28 pb-12">
      {/* Hero */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-10 items-end">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
              О СТУДИИ · THINKERS & DOERS
            </div>
            <h1 className="mt-3 font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase leading-[0.94] text-white">
              Мы создаём <span className="clipped-violet-blue">phygital</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F9F9F9]/80">
              Мы создаём интерактивные <span className="whitespace-nowrap">3D-продукты</span>, которые притягивают взгляд и вовлекают гостей в диалог с брендом. Собственные экраны VisionBox, <span className="whitespace-nowrap">in-house</span> разработка и <span className="whitespace-nowrap">3D-продакшн</span>, <span className="whitespace-nowrap">ИИ-продукты</span>, а также <span className="whitespace-nowrap">премиальная indoor-сеть</span> — всё внутри одной студии.
            </p>
          </div>

          <div className="flex justify-start lg:justify-end">
            <OmegaDoorwaySVG variant="purple" className="w-36 h-28" />
          </div>
        </div>
      </section>

      {/* OUR SERVICES: 5-Card Bento Grid (3 top + 2 bottom, grayscale -> color on hover!) */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-12">
        <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white mb-6">
          Наши услуги
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {ABOUT_SERVICES.map((srv, idx) => {
            const colSpan = idx < 3 ? 'md:col-span-2' : 'md:col-span-3';
            const img = SERVICE_IMAGES[idx];
            const isFlipped = flippedNum === srv.num;
            const openServiceModal = () =>
              onPlayReel?.({
                title: srv.title,
                subtitle: srv.short,
                detail: srv.detail,
                image: img,
                video: srv.video,
                duration: srv.duration || '0:42',
              });

            const handleCardClick = () => {
              const isTouch =
                typeof window !== 'undefined' &&
                window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches;
              if (isTouch && !isFlipped) {
                setFlippedNum(srv.num);
                return;
              }
              openServiceModal();
            };

            return (
              <div
                key={srv.num}
                onClick={handleCardClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openServiceModal();
                  }
                }}
                data-no-fluid
                className={`${colSpan} service-flip-card ${
                  isFlipped ? 'is-flipped' : ''
                } group relative h-[22rem] sm:h-[24rem] cursor-pointer focus:outline-none`}
              >
                <div className="service-flip-inner">
                  {/* FRONT FACE: Full-color hover aesthetic by default, 2-line preview */}
                  <div className="service-flip-face overflow-hidden rounded-2xl border border-[#BF56FF]/45 bg-[#121216] p-6 flex flex-col justify-between shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
                    <img
                      src={img}
                      alt={srv.title}
                      loading="lazy"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-[1.03] object-cover opacity-75"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.62) 48%, rgba(0,0,0,0.92) 100%)',
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openServiceModal();
                        }}
                        aria-label={`Превью: ${srv.title}`}
                        className="btn-press flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white backdrop-blur-md hover:border-[#BF56FF]"
                      >
                        <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-white" />
                      </button>
                      <span className="font-mono text-sm font-semibold text-white/90 tabular-nums">
                        {srv.num}
                      </span>
                    </div>

                    <div className="relative z-10 mt-auto pt-4">
                      <h3 className="font-display text-lg sm:text-xl font-bold uppercase leading-snug text-white wrap-balance">
                        {srv.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs sm:text-sm leading-relaxed text-[#F9F9F9]/85">
                        {srv.short}
                      </p>
                      <span className="mt-3 inline-block font-mono text-[10px] uppercase tracking-[0.14em] text-[#BF56FF]">
                        Подробнее +
                      </span>
                    </div>
                  </div>

                  {/* BACK FACE: 180-degree flipped with full expanded description */}
                  <div className="service-flip-face service-flip-back overflow-hidden rounded-2xl border border-[#BF56FF]/75 bg-[#12101A] p-6 flex flex-col justify-between shadow-[0_18px_50px_rgba(191,86,255,0.18)]">
                    <img
                      src={img}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-20 blur-[3px]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(155deg, rgba(28,16,46,0.92) 0%, rgba(12,12,18,0.95) 60%, rgba(18,12,28,0.96) 100%)',
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openServiceModal();
                        }}
                        aria-label={`Открыть видео-превью: ${srv.title}`}
                        className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#BF56FF]/70 bg-[#BF56FF]/20 text-white backdrop-blur-md hover:bg-[#BF56FF]/35"
                      >
                        <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-white" />
                      </button>
                      <span className="font-mono text-sm font-semibold text-[#BF56FF] tabular-nums">
                        {srv.num}
                      </span>
                    </div>

                    <div className="no-scrollbar relative z-10 my-3 flex-1 overflow-y-auto pr-1">
                      <h3 className="font-display text-base sm:text-lg font-bold uppercase leading-snug text-white wrap-balance">
                        {srv.title}
                      </h3>
                      <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#F9F9F9]/90">
                        {srv.short}
                      </p>
                      {srv.detail && (
                        <p className="mt-2.5 border-t border-white/15 pt-2.5 text-xs sm:text-sm leading-relaxed text-[#F9F9F9]/75">
                          {srv.detail}
                        </p>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#BF56FF] group-hover:text-white transition-colors">
                        Смотреть ролик →
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">
                        Подробнее +
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* OUR PROCESS: Centered Staggered 01..07 Pyramid (exact /about signature) */}
      <section className="process-pyramid mx-auto max-w-[90rem] px-5 md:px-10 py-20 md:py-28">
        <div className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#828282] mb-10">
          Наш процесс
        </div>

        <div className="mx-auto flex max-w-4xl flex-col items-center space-y-5 text-center">
          {PROCESS_STEPS.map((step) => (
            <div key={step.num} className="process-step-row group">
              <div className="flex items-start justify-center gap-2.5">
                <sup className="font-mono text-xs text-[#BF56FF] pt-2 tabular-nums">
                  {step.num}
                </sup>
                <div className="font-display text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white">
                  {step.title}
                </div>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#828282] max-w-md mx-auto">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* TEAM / DEPARTMENTS (matching /about Team pills) */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase text-white">
            Команда и отделы
          </h2>
          <span className="font-display text-sm uppercase tracking-[0.14em] text-[#BF56FF]">
            Давайте создадим магию!
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DEPARTMENTS.map((dept) => (
            <div
              key={dept.name}
              className="glass-panel flex min-h-[15rem] flex-col justify-between rounded-2xl p-6"
            >
              <h3 className="font-display text-2xl font-bold uppercase text-white">
                {dept.name}
              </h3>
              <div className="flex flex-wrap gap-2 pt-6">
                {dept.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <BriefSection onOpenWizard={() => onNavigate('brief')} />
    </div>
  );
}
