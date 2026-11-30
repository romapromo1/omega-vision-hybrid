import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Menu } from 'lucide-react';

const NAV_LINKS = [
  { id: 'about', label: 'О студии' },
  { id: 'installations', label: 'VisionBox' },
  { id: 'works', label: 'Проекты' },
  { id: 'indoor', label: 'Индор-сеть' },
];

const DIRECTIONS = [
  { id: 'installations', label: 'Аренда VisionBox', sub: '86″ 4K железо и интерактив' },
  { id: 'studio', label: '3D, Motion и разработка', sub: 'Интерактивные продукты, AI и 3D' },
  { id: 'indoor', label: 'Реклама в Индоре', sub: '10 падел-клубов и «Магнит» СПб' },
];

export default function Navbar({
  activeRoute,
  showLogo = true,
  onNavigate,
  onOpenMenu,
  onOpenCalculator,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef(null);
  const closeTimerRef = useRef(null);

  const openDropdown = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDropdownOpen(true);
  };

  const scheduleCloseDropdown = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setDropdownOpen(false);
      closeTimerRef.current = null;
    }, 120);
  };

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-[500] pointer-events-none">
      {/* Separate blurred background layer so child dropdowns keep independent backdrop-filter blur */}
      <div aria-hidden="true" className="glass-nav pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex max-w-[90rem] items-center justify-between px-5 py-4 md:px-10 md:py-5">
        {/* Left: Omega Vision SVG Logo (descends into top-left corner as Hero words exit left/right) */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex items-center gap-3 transition-[opacity,transform] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] btn-press ${
            showLogo
              ? 'pointer-events-auto opacity-100 translate-y-0'
              : 'pointer-events-none opacity-0 -translate-y-6'
          }`}
          aria-hidden={!showLogo}
          tabIndex={showLogo ? 0 : -1}
          aria-label="Omega Vision — На главную"
        >
          <img
            src="./assets/omega-vision-logo.svg"
            alt="Omega Vision"
            className="h-7 md:h-8 w-auto brightness-0 invert transition-opacity duration-200 hover:opacity-80"
          />
        </button>

        {/* Center: Desktop Links + Hover Directions Dropdown */}
        <nav className="pointer-events-auto hidden lg:flex h-9 items-center gap-8" aria-label="Основная навигация">
          {NAV_LINKS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group relative inline-flex items-center py-1 text-xs font-bold uppercase tracking-[0.14em] leading-none transition-colors duration-200 hover:text-white ${
                  isActive ? 'text-white' : 'text-[#F9F9F9]/85'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`absolute left-0 bottom-0 h-[1.5px] bg-white transition-all duration-300 ${
                    isActive ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </button>
            );
          })}

          <div
            ref={dropRef}
            className="relative"
            onMouseEnter={openDropdown}
            onMouseLeave={scheduleCloseDropdown}
          >
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-expanded={dropdownOpen}
              className={`group relative flex items-center gap-1.5 py-1 text-xs font-bold uppercase tracking-[0.14em] leading-none transition-colors duration-200 hover:text-white ${
                activeRoute === 'studio' ? 'text-white' : 'text-[#F9F9F9]/85'
              }`}
            >
              <span>Направления</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  dropdownOpen ? 'rotate-180 text-white' : ''
                }`}
              />
              <span
                className={`absolute left-0 bottom-0 h-[1.5px] bg-white transition-all duration-300 ${
                  activeRoute === 'studio' ? 'w-full' : 'w-0 group-hover:w-full'
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 top-full pt-6 w-80">
                <div className="glass-dropdown rounded-2xl p-2 shadow-2xl">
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
                      <span className="text-xs font-bold uppercase tracking-[0.08em] text-white">
                        {dir.label}
                      </span>
                      <span className="mt-0.5 text-[11px] font-medium text-[#828282]">{dir.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Right: Calculator CTA + Menu Trigger */}
        <div className="pointer-events-auto flex items-center gap-3 md:gap-4">
          <button
            type="button"
            onClick={onOpenCalculator}
            className="btn-press inline-flex items-center rounded-full border border-white/30 bg-white/5 px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md transition-colors hover:border-[#BF56FF] hover:text-[#BF56FF]"
          >
            Расчёт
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
