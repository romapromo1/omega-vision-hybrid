import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowUpRight } from 'lucide-react';
import { CONTACT } from '../data/omegaHybridData';
import MediaSlot from './MediaSlot';
import OmegaDoorwaySVG from './OmegaDoorwaySVG';

const MENU_ITEMS = [
  { id: 'home', label: 'Главная' },
  { id: 'about', label: 'О студии' },
  { id: 'installations', label: 'VisionBox' },
  { id: 'works', label: 'Проекты' },
  { id: 'studio', label: '3D, Motion и разработка' },
  { id: 'indoor', label: 'Индор-сеть' },
  { id: 'brief', label: 'Расчёт' },
];

export default function SlideMenu({ open, activeRoute, onClose, onNavigate, onPlayReel }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[950] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '105%' }}
            animate={{ x: 0 }}
            exit={{ x: '105%' }}
            transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
            className="select-none relative z-10 m-2 sm:m-5 flex h-[calc(100svh-1rem)] sm:h-[calc(100svh-2.5rem)] w-full max-w-[34rem] flex-col justify-between overflow-y-auto rounded-[1.875rem] border border-white/10 bg-[#181818] px-7 pb-7 pt-14 shadow-2xl"
            aria-label="Меню сайта"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть меню"
              className="btn-press absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-[#FFFF00] hover:text-[#FFFF00]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4 flex items-center justify-between">
              <img
                src="./assets/omega-vision-logo.svg"
                alt="Omega Vision"
                className="h-6 w-auto brightness-0 invert opacity-80"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#828282]">
                PHYGITAL · 86″ 4K
              </span>
            </div>

            <div className="my-auto flex items-center justify-between gap-6 py-4">
              <nav className="flex flex-col gap-3 sm:gap-3.5">
                {MENU_ITEMS.map((item) => {
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        onClose();
                      }}
                      className={`text-left font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight transition-transform duration-300 hover:translate-x-2 ${
                        isActive ? 'clipped-active-link' : 'clipped-silver hover:opacity-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              <div className="hidden sm:block w-36 shrink-0 rotate-3">
                <MediaSlot
                  image="./media/visionbox-black-monolith.jpg"
                  alt="Шоурил Omega Vision"
                  badge="REEL"
                  duration="1:05"
                  aspectClass="aspect-[9/16]"
                  compact
                  onPlay={() => {
                    onClose();
                    onPlayReel?.({
                      title: 'Omega Vision Showreel 2026',
                      subtitle: 'Интерактивные 3D-экраны VisionBox 86″ 4K · AI-аватары · Геймификация',
                      image: './media/visionbox-black-monolith.jpg',
                      duration: '1:05',
                    });
                  }}
                />
              </div>
            </div>

            {/* Bottom Row: Contact pills + Yellow Omega Doorway motif */}
            <div className="border-t border-white/10 pt-5 flex items-end justify-between gap-4">
              <div className="space-y-2.5">
                <div>
                  <div className="text-xs font-medium text-white">{CONTACT.person}</div>
                  <div className="text-[11px] text-[#828282]">{CONTACT.cities}</div>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.1em]">
                  <a
                    href={CONTACT.phoneHref}
                    className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 text-[#F9F9F9] hover:border-[#FFFF00] hover:text-[#FFFF00] transition-colors tabular-nums"
                  >
                    {CONTACT.phoneDisplay}
                  </a>
                  <a
                    href={CONTACT.emailHref}
                    className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 text-[#828282] hover:text-white transition-colors"
                  >
                    Email
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <OmegaDoorwaySVG variant="yellow" className="w-24 h-20 shrink-0" />
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
