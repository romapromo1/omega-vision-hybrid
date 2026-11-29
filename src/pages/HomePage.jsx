import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowUpRight,
  LayoutGrid,
  GalleryHorizontalEnd,
  Play,
} from 'lucide-react';
import {
  CLIENT_COLUMNS,
  CONTACT,
  PORTAL_PILLARS,
  WORKS_COLLECTION,
} from '../data/omegaHybridData';
import MediaSlot from '../components/MediaSlot';
import BriefSection from '../components/BriefSection';
import OmegaDoorwaySVG from '../components/OmegaDoorwaySVG';
import HeroLogo from '../components/HeroLogo';

gsap.registerPlugin(ScrollTrigger);

const MISSION_WORDS =
  'Мы — технологическая phygital-студия на стыке 3D-искусства, инженерии и живых пространств. В мире плоского контента реальный объём 86″ 4K останавливает поток и превращает взгляд в контакт, диалог и продажу.'.split(
    ' '
  );

const PILLAR_COLORS = {
  installations: {
    letterClass: 'clipped-violet-blue',
    glow: 'rgba(227, 0, 198, 0.35)',
  },
  studio: {
    letterStyle: { color: '#2400FF' },
    glow: 'rgba(36, 0, 255, 0.35)',
  },
  indoor: {
    letterStyle: { color: '#FFFF00' },
    glow: 'rgba(255, 255, 0, 0.28)',
  },
};

function TiltPortalCard({ card, onNavigate, onPlayReel }) {
  const cardRef = useRef(null);
  const styleCfg = PILLAR_COLORS[card.id] || PILLAR_COLORS.installations;

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1100px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateZ(10px)`;
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = 'perspective(1100px) rotateY(0deg) rotateX(0deg) translateZ(0px)';
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={() => onNavigate(card.route)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onNavigate(card.route);
        }
      }}
      data-no-fluid
      className="group relative flex h-full min-h-[30rem] lg:min-h-[38rem] flex-col justify-between overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#111114]/90 p-6 sm:p-7 transition-all duration-300 ease-out hover:border-white/30"
    >
      {/* Background Video-Reel Poster revealed vividly on hover (exact Hybrid card behavior) */}
      <img
        src={card.image}
        alt={card.name}
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 grayscale transition-all duration-500 group-hover:scale-105 group-hover:opacity-65 group-hover:grayscale-0"
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,10,12,0.88) 0%, rgba(10,10,12,0.55) 50%, rgba(10,10,12,0.92) 100%)',
        }}
      />

      {/* Top Row: Clipped Silver Kicker + Play Reel Trigger */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="clipped-silver font-display text-lg sm:text-xl font-bold uppercase leading-snug max-w-[14ch]">
          {card.kicker}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayReel({
              title: `${card.prefix} ${card.name} — ${card.kicker}`,
              subtitle: card.summary,
              image: card.image,
              duration: card.reelDuration,
            });
          }}
          aria-label={`Смотреть видео-заглушку: ${card.name}`}
          className="btn-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition-all duration-300 hover:scale-110 hover:border-[#BF56FF] hover:bg-[#BF56FF]/25"
        >
          <Play className="h-4 w-4 translate-x-[1px] fill-white text-white" />
        </button>
      </div>

      {/* Center Iconic Stacked Monogram (matching Hybrid's H / DIRECTION / X) */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-8 select-none">
        <span
          className={`font-display text-6xl sm:text-7xl font-black leading-[0.82] ${
            styleCfg.letterClass || ''
          }`}
          style={styleCfg.letterStyle}
        >
          O
        </span>
        <span className="my-1.5 font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.12em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
          {card.name}
        </span>
        <span
          className={`font-display text-6xl sm:text-7xl font-black leading-[0.82] ${
            styleCfg.letterClass || ''
          }`}
          style={styleCfg.letterStyle}
        >
          V
        </span>
      </div>

      {/* Bottom Row: Arrow + Floating Pill Tags */}
      <div className="relative z-10 flex items-end justify-between gap-3">
        <span className="text-xl text-white/80 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
          ↗
        </span>

        <div className="flex flex-wrap justify-end gap-1.5 max-w-[16rem]">
          {card.tags.map((t) => (
            <span
              key={t}
              className="rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[10px] font-medium text-[#F9F9F9]/85 backdrop-blur-md"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage({ onNavigate, onPlayReel, onSelectCase }) {
  const rootRef = useRef(null);
  const swiperRef = useRef(null);
  const [worksView, setWorksView] = useState('grid'); // 'grid' | 'carousel'

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // 1. Scrubbed word-by-word mission reveal
      const missionWords = gsap.utils.toArray('.mission-scrub-word');
      if (missionWords.length) {
        gsap.fromTo(
          missionWords,
          { opacity: 0.16 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: 'none',
            scrollTrigger: {
              trigger: '.mission-pin-zone',
              start: 'top 65%',
              end: 'bottom 75%',
              scrub: true,
            },
          }
        );
      }

      // 2. Curved wave reveal on "Мы работаем с брендами"
      const waveChars = gsap.utils.toArray('.human-wave-word');
      if (waveChars.length) {
        gsap.fromTo(
          waveChars,
          { opacity: 0.15, y: 26 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.06,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.brands-parallax-section',
              start: 'top 70%',
              end: 'top 25%',
              scrub: true,
            },
          }
        );
      }

      // 3. Staggered 4-column brand wall parallax speeds
      const colSpeeds = [-60, -145, -90, -175];
      gsap.utils.toArray('.brand-parallax-col').forEach((col, i) => {
        gsap.to(col, {
          y: colSpeeds[i % colSpeeds.length],
          ease: 'none',
          scrollTrigger: {
            trigger: '.brands-parallax-section',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const scrollWorks = (dir) => {
    const el = swiperRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 380, behavior: 'smooth' });
  };

  return (
    <div ref={rootRef} className="relative z-10 w-full">
      {/* 1. HERO STAGE (100svh) — Monumental Omega Vision SVG Logo over Fluid Sim */}
      <section
        id="top"
        className="relative flex min-h-[100svh] w-full flex-col items-center justify-between px-5 pb-10 pt-28 md:px-10"
      >
        <div className="my-auto flex flex-col items-center text-center">
          <HeroLogo />
        </div>

        {/* Bottom Scroll Indicator */}
        <a
          href="#magic"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('magic')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="btn-press group flex items-center gap-2 text-center"
        >
          <span className="text-xs sm:text-sm font-medium text-[#F9F9F9]/85 group-hover:text-white transition-colors">
            Листайте вниз, чтобы увидеть магию
          </span>
          <ArrowDown className="h-4 w-4 text-white/80 transition-transform duration-300 group-hover:translate-y-1 group-hover:text-[#BF56FF]" />
        </a>
      </section>

      {/* 2. THREE PILLARS GRID (#magic) */}
      <section id="magic" className="w-full py-12 md:py-20">
        <div className="mx-auto max-w-[90rem] px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {PORTAL_PILLARS.map((card) => (
              <TiltPortalCard
                key={card.id}
                card={card}
                onNavigate={onNavigate}
                onPlayReel={onPlayReel}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3. STICKY SCRUBBED MISSION STATEMENT (exact Hybrid Xperience layout: Video Reel left + Scrubbed Text right + Doorway bottom-right) */}
      <section className="mission-pin-zone relative w-full min-h-[140svh]">
        <div className="sticky top-0 flex min-h-[100svh] flex-col justify-between py-20 md:py-24">
          <div className="mx-auto w-full max-w-[90rem] px-5 md:px-10 flex flex-col justify-between gap-10 my-auto">
            <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-10 lg:gap-20 items-start">
              {/* Left: Mini Video Reel Placeholder + "МЫ СОЗДАЁМ МАГИЮ" */}
              <div className="max-w-sm">
                <MediaSlot
                  image="./media/event-holo-teleport.jpg"
                  alt="VisionBox 86 4K превью"
                  badge="REEL · VISIONBOX"
                  duration="0:35"
                  aspectClass="aspect-[16/10]"
                  compact
                  onPlay={() =>
                    onPlayReel({
                      title: 'Omega Vision — Как работает VisionBox 86″',
                      subtitle: 'Живой объём, AI-аватары и интерактивные сценарии на площадках.',
                      image: './media/event-holo-teleport.jpg',
                      duration: '0:35',
                    })
                  }
                />
                <div className="mt-4 font-display text-xs uppercase tracking-[0.18em] text-[#828282]">
                  МЫ <span className="text-white">СОЗДАЁМ</span> МАГИЮ
                </div>
              </div>

              {/* Right: Mission & Vision + Scrubbed Copy + Yellow Hover Pill */}
              <div>
                <h2 className="font-display text-3xl sm:text-5xl font-black uppercase leading-none text-white">
                  МИССИЯ И ВИДЕНИЕ
                </h2>

                <p className="mt-6 font-sans text-lg sm:text-2xl font-medium leading-[1.4] text-[#F9F9F9] max-w-[38ch]">
                  {MISSION_WORDS.map((word, idx) => (
                    <span key={idx} className="mission-scrub-word inline-block mr-[0.28em]">
                      {word}
                    </span>
                  ))}
                </p>

                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="btn-press mt-8 inline-flex h-12 items-center gap-2 rounded-full border border-[#F9F9F9] bg-white/[0.02] px-10 text-xs font-semibold uppercase tracking-[0.14em] text-[#F9F9F9] backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:border-[#FFFF00] hover:text-[#FFFF00]"
                >
                  → О студии
                </button>
              </div>
            </div>

            {/* Footer of Sticky Mission: Social/Contact pills left + Omega Doorway right */}
            <div className="flex flex-wrap items-end justify-between gap-6 pt-6">
              <div>
                <div className="mb-2.5 text-xs text-[#828282]">Контакты:</div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={CONTACT.phoneHref}
                    className="rounded-full border border-white/25 px-4 py-1.5 font-mono text-xs text-white hover:border-[#BF56FF] transition-colors tabular-nums"
                  >
                    {CONTACT.phoneDisplay}
                  </a>
                  <a
                    href={CONTACT.emailHref}
                    className="rounded-full border border-white/25 px-4 py-1.5 text-xs text-white hover:border-[#BF56FF] transition-colors"
                  >
                    Email
                  </a>
                </div>
              </div>

              <OmegaDoorwaySVG variant="purple" className="w-28 h-24" />
            </div>
          </div>
        </div>
      </section>

      {/* 4. FULL-SCREEN SHOWREEL STAGE (85svh with Play Placeholder) */}
      <section className="w-full py-10">
        <div className="mx-auto max-w-[90rem] px-5 md:px-10">
          <MediaSlot
            image="./media/projects/visionbox-showroom-hero.jpg"
            alt="Omega Vision Showreel 2026"
            badge="SHOWREEL 2026 · VISIONBOX 86″ 4K"
            duration="1:15"
            aspectClass="aspect-[16/9] max-h-[82svh] w-full"
            onPlay={() =>
              onPlayReel({
                title: 'Omega Vision — Главный шоурил 2026',
                subtitle:
                  'Объёмные 3D-инсталляции, AI-фотокиоски, гироскоп-игры и живые интеграции в ТЦ и падел-клубах.',
                image: './media/projects/visionbox-showroom-hero.jpg',
                duration: '1:15',
              })
            }
          />
        </div>
      </section>

      {/* 5. EDITORIAL SPLIT: "WE CREATE MAGIC / КТО МЫ" (with bold yellow caption on tall video card) */}
      <section className="w-full py-20 md:py-28">
        <div className="mx-auto max-w-[90rem] px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-16 items-stretch">
            <div className="flex flex-col justify-between gap-12 py-4">
              <h2 className="clipped-violet-blue font-display text-4xl sm:text-6xl font-black uppercase leading-[0.98]">
                Мы создаём
                <br />
                магию
              </h2>

              <div className="space-y-4 max-w-[38ch] text-base sm:text-lg leading-relaxed text-[#F9F9F9]/85">
                <p>
                  Omega Vision — не агентство и не просто аренда оборудования. Мы объединяем инженеров, 3D-художников и AI-разработчиков в единую phygital-команду.
                </p>
                <p className="text-[#828282]">
                  Собственное железо 86″ 4K на RTX 5090, сенсорика без контроллеров и первый концепт уже через 1 день.
                </p>
              </div>
            </div>

            <div className="relative">
              <MediaSlot
                image="./media/event-cyber-hologram.jpg"
                alt="Голографическая 3D-инсталляция"
                badge="PHYGITAL · 86″ 4K"
                duration="0:54"
                aspectClass="aspect-[4/5] max-h-[78svh] w-full"
                onPlay={() =>
                  onPlayReel({
                    title: 'Мы создаём это для любознательных',
                    subtitle: 'Симбиоз 3D-голограмм, генеративного ИИ и живого физического пространства.',
                    image: './media/event-cyber-hologram.jpg',
                    duration: '0:54',
                  })
                }
              />
              <div className="pointer-events-none absolute bottom-6 left-6 right-6 font-display text-2xl sm:text-4xl font-black uppercase leading-[0.98] text-[#FFFF00] drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
                Мы делаем это
                <br />
                для смелых брендов
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. OUR WORKS (#top-work) — Dual Grid / Carousel + Big Glass Video Card Modal */}
      <section id="top-work" className="w-full py-16 md:py-24">
        <div className="mx-auto max-w-[90rem] px-5 md:px-10">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-10">
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white">
              Наши проекты
            </h2>

            <span className="font-mono text-xs tracking-[0.22em] text-[#F9F9F9]/80 tabular-nums">
              01 — {String(WORKS_COLLECTION.length).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={() => onNavigate('works')}
              className="btn-press clipped-silver text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] hover:opacity-80"
            >
              Смотреть все
            </button>
          </div>

          {/* Works Content: Compact Grid OR Horizontal Carousel */}
          {worksView === 'grid' ? (
            <div className="mx-auto grid max-w-4xl grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {WORKS_COLLECTION.map((item) => (
                <article
                  key={item.id}
                  onClick={() => onSelectCase(item)}
                  className="glass-panel group rounded-[0.6rem] p-2 transition-all duration-300 hover:scale-[1.04] hover:border-[#BF56FF]"
                >
                  <MediaSlot
                    image={item.image}
                    alt={item.client}
                    badge={item.index}
                    duration={item.reelDuration}
                    aspectClass="aspect-[9/15]"
                    compact
                    onPlay={() =>
                      onPlayReel({
                        title: `${item.client} — ${item.format}`,
                        subtitle: item.short,
                        image: item.image,
                        duration: item.reelDuration,
                      })
                    }
                  />
                  <div className="mt-2 px-1 flex items-center justify-between gap-1.5">
                    <span className="truncate text-[11px] font-semibold uppercase text-white">
                      {item.client}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[#BF56FF] tabular-nums">
                      {item.metric}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="relative">
              <div
                ref={swiperRef}
                className="no-scrollbar flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory"
              >
                {WORKS_COLLECTION.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => onSelectCase(item)}
                    className="glass-panel group relative w-[16.5rem] sm:w-[19.5rem] shrink-0 snap-start rounded-[0.85rem] p-3.5 transition-all duration-300 hover:scale-[1.03] hover:border-[#BF56FF]"
                  >
                    <MediaSlot
                      image={item.image}
                      alt={item.client}
                      badge={`${item.index} · ${item.category}`}
                      duration={item.reelDuration}
                      aspectClass="aspect-[9/15]"
                      onPlay={() =>
                        onPlayReel({
                          title: `${item.client} — ${item.format}`,
                          subtitle: item.short,
                          image: item.image,
                          duration: item.reelDuration,
                        })
                      }
                    />
                    <div className="mt-3.5 flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold uppercase text-white">
                          {item.client}
                        </h3>
                        <p className="mt-1 text-xs text-[#828282] line-clamp-2">{item.format}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#BF56FF]/40 bg-[#BF56FF]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#BF56FF] tabular-nums">
                        {item.metric}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Works Controls (exact Hybrid Xperience bottom-left Grid/Swiper toggle) */}
          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWorksView(worksView === 'grid' ? 'carousel' : 'grid')}
                aria-label="Переключить вид ленты и сетки"
                className="btn-press flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#BF56FF]"
              >
                {worksView === 'grid' ? (
                  <GalleryHorizontalEnd className="h-4 w-4 text-[#BF56FF]" />
                ) : (
                  <LayoutGrid className="h-4 w-4 text-[#BF56FF]" />
                )}
              </button>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#828282]">
                {worksView === 'grid' ? 'Сетка 12 кейсов · клик по карточке' : 'Карусель · переключите на сетку'}
              </span>
            </div>

            {worksView === 'carousel' && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => scrollWorks(-1)}
                  aria-label="Предыдущие"
                  className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-[#BF56FF]"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => scrollWorks(1)}
                  aria-label="Следующие"
                  className="btn-press flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-[#BF56FF]"
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. STAGGERED FLOATING BRAND COLUMNS ("Мы работаем с брендами") */}
      <section className="brands-parallax-section relative w-full py-24 md:py-32 overflow-hidden">
        <div className="mx-auto max-w-[90rem] px-5 md:px-10">
          {/* Pinned Center Headline */}
          <div className="sticky top-[38svh] z-0 flex flex-col items-center text-center pointer-events-none pb-24">
            <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-black uppercase leading-[1.08] text-white/90 wrap-balance">
              {'Мы работаем с брендами'.split(' ').map((w, i) => (
                <span key={i} className="human-wave-word inline-block mr-[0.28em]">
                  {w}
                </span>
              ))}
            </h2>
            <p className="font-display text-2xl sm:text-4xl md:text-5xl font-semibold uppercase leading-[1.15] text-white/60 mt-1">
              и технологиями будущего
            </p>
          </div>

          {/* 4 Staggered Parallax Columns */}
          <div className="relative z-10 mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 items-start">
            {CLIENT_COLUMNS.map((col, colIdx) => (
              <div
                key={colIdx}
                className={`brand-parallax-col flex flex-col gap-3 sm:gap-5 ${
                  colIdx === 1 ? 'mt-16' : colIdx === 2 ? 'mt-8' : colIdx === 3 ? 'mt-24' : ''
                }`}
              >
                {col.map((brand) => (
                  <div
                    key={brand.name}
                    className={`glass-panel flex ${brand.h} w-full flex-col items-center justify-center rounded-[0.75rem] p-4 text-center transition-colors duration-300 hover:border-[#BF56FF]/60 hover:bg-white/[0.08]`}
                  >
                    <div className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                      {brand.name}
                    </div>
                    <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282]">
                      {brand.tag}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. BRIEF & CONTACT FORM */}
      <BriefSection onOpenWizard={() => onNavigate('brief')} />
    </div>
  );
}
