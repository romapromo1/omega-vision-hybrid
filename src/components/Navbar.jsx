import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Menu } from 'lucide-react';

const NAV_LINKS = [
  { id: 'about', label: 'О студии' },
  { id: 'works', label: 'Проекты' },
  { id: 'indoor', label: 'Индор-сеть' },
  { id: 'brief', label: 'Бриф' },
];

const DIRECTIONS = [
  { id: 'installations', label: 'Инсталляции · VisionBox', sub: '86″ 4K железо и механики' },
  { id: 'studio', label: '3D & Motion Студия', sub: 'Конфигураторы, AI-аватар, ролики' },
  { id: 'indoor', label: 'Indoor-реклама', sub: '10 падел-клубов и «Магнит» СПб' },
];

export default function Navbar({
  activeRoute,
  showLogo = true,
  onNavigate,
  onOpenMenu,
  onDiscoverMagic,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="glass-nav fixed top-0 left-0 right-0 z-[500] pointer-events-none">
      <div className="mx-auto flex max-w-[90rem] items-center justify-between px-5 py-4 md:px-10 md:py-5">
        {/* Left: Omega Vision SVG Logo (hidden while centered Hero logo is in view) */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex items-center gap-3 transition-all duration-300 hover:opacity-80 btn-press ${
            showLogo
              ? 'pointer-events-auto opacity-100 translate-y-0'
              : 'pointer-events-none opacity-0 -translate-y-1'
          }`}
          aria-hidden={!showLogo}
          tabIndex={showLogo ? 0 : -1}
          aria-label="Omega Vision — На главную"
        >
          <img
            src="./assets/omega-vision-logo.svg"
            alt="Omega Vision"
            className="h-7 md:h-8 w-auto brightness-0 invert"
          />
        </button>

        {/* Center: Desktop Links + Directions Dropdown */}
        <nav className="pointer-events-auto hidden lg:flex items-center gap-7" aria-label="Основная навигация">
          {NAV_LINKS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group relative py-1 text-xs font-medium uppercase tracking-[0.14em] text-[#F9F9F9]/85 transition-colors hover:text-white"
              >
                <span className={isActive ? 'text-[#BF56FF]' : ''}>{item.label}</span>
                <span
                  className={`absolute left-0 bottom-0 h-[1px] bg-gradient-to-r from-[#E300C6] to-[#2400FF] transition-all duration-300 ${
                    isActive ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </button>
            );
          })}

          <div ref={dropRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-expanded={dropdownOpen}
              className="group flex items-center gap-1.5 py-1 text-xs font-medium uppercase tracking-[0.14em] text-[#F9F9F9]/85 transition-colors hover:text-white"
            >
              <span
                className={
                  ['installations', 'studio'].includes(activeRoute) ? 'text-[#BF56FF]' : ''
                }
              >
                Направления
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  dropdownOpen ? 'rotate-180 text-[#BF56FF]' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="glass-modal absolute left-0 top-full mt-3 w-72 rounded-2xl p-2 shadow-2xl">
                {DIRECTIONS.map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onNavigate(dir.id);
                    }}
                    className="flex w-full flex-col items-start rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-white/10"
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-white">
                      {dir.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#828282]">{dir.sub}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right: Discover Magic CTA + Menu Trigger */}
        <div className="pointer-events-auto flex items-center gap-3 md:gap-4">
          <button
            type="button"
            onClick={onDiscoverMagic}
            className="btn-press hidden sm:inline-flex items-center rounded-full border border-white/25 bg-white/5 px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-white backdrop-blur-md transition-colors hover:border-[#BF56FF] hover:text-[#BF56FF]"
          >
            Запустить магию
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Открыть меню навигации"
            className="btn-press flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white backdrop-blur-md transition-colors hover:border-[#BF56FF] hover:text-[#BF56FF]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
