import React from 'react';
import { ArrowUp } from 'lucide-react';
import { CONTACT } from '../data/omegaHybridData';
import { LEGAL_ENTITY, openCookieSettings } from '../data/legalConfig';
import OmegaDoorwaySVG from './OmegaDoorwaySVG';

export default function SiteFooter({ onNavigate }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer-aura relative z-10 w-full overflow-hidden border-t border-white/10 pt-14 pb-6">
      <div className="mx-auto max-w-[90rem] px-5 md:px-10">
        {/* Top Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-12 border-b border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <a
              href={CONTACT.emailHref}
              className="text-sm font-medium text-[#F9F9F9] hover:text-[#BF56FF] transition-colors"
            >
              {CONTACT.email}
            </a>
            <a
              href={CONTACT.phoneHref}
              className="text-sm font-mono text-[#828282] hover:text-white transition-colors tabular-nums"
            >
              {CONTACT.phoneDisplay}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs uppercase tracking-[0.14em] text-[#828282]">
            <button type="button" onClick={() => onNavigate('installations')} className="hover:text-white transition-colors">
              Инсталляции
            </button>
            <button type="button" onClick={() => onNavigate('studio')} className="hover:text-white transition-colors">
              3D Студия
            </button>
            <button type="button" onClick={() => onNavigate('indoor')} className="hover:text-white transition-colors">
              Индор
            </button>
            <button type="button" onClick={() => onNavigate('works')} className="hover:text-white transition-colors">
              Проекты
            </button>
          </div>
        </div>

        {/* Center Callout + Glowing Omega Doorway */}
        <div className="relative py-16 md:py-24 flex flex-col md:flex-row items-start md:items-center justify-between gap-10">
          <button type="button" onClick={() => onNavigate('brief')} className="group text-left">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl font-bold uppercase tracking-tight leading-none text-white group-hover:text-[#BF56FF] transition-colors">
              Давайте создадим магию
            </span>
          </button>

          <OmegaDoorwaySVG variant="purple" className="w-32 h-28 shrink-0" />
        </div>

        {/* Copyright + Legal Links (152-FZ / Cookie) + Gradient Orb Up Button */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 text-xs text-[#828282]">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="text-[#F9F9F9]/75 hover:text-[#BF56FF] transition-colors underline underline-offset-4 decoration-white/20"
              >
                Политика ПДн (152-ФЗ)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('consent')}
                className="text-[#F9F9F9]/75 hover:text-[#BF56FF] transition-colors underline underline-offset-4 decoration-white/20"
              >
                Согласие на ПДн
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cookies')}
                className="text-[#F9F9F9]/75 hover:text-[#BF56FF] transition-colors underline underline-offset-4 decoration-white/20"
              >
                Политика cookie
              </button>
              <button
                type="button"
                onClick={openCookieSettings}
                className="text-[#F9F9F9]/75 hover:text-[#BF56FF] transition-colors underline underline-offset-4 decoration-white/20"
              >
                Настройки cookie
              </button>
              <button
                type="button"
                onClick={() => onNavigate('requisites')}
                className="text-[#F9F9F9]/75 hover:text-[#BF56FF] transition-colors underline underline-offset-4 decoration-white/20"
              >
                Реквизиты
              </button>
            </div>
            <div className="text-[11px] text-[#828282]">
              © 2026 OMEGA VISION · {LEGAL_ENTITY.shortName} · ИНН {LEGAL_ENTITY.inn} · ОГРН{' '}
              {LEGAL_ENTITY.ogrn} · {CONTACT.cities}
            </div>
          </div>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Наверх"
            className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-110"
            style={{ backgroundImage: 'linear-gradient(#112fff, #8248ff)' }}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>

        {/* Colossal Crop Watermark (matching .big-footer-text) */}
        <div className="pointer-events-none select-none overflow-hidden pt-2" aria-hidden="true">
          <div className="font-display text-[17vw] md:text-[13.5rem] font-black uppercase leading-[0.72] tracking-tighter text-white/[0.08]">
            OMEGA
          </div>
          <div className="font-display text-[17vw] md:text-[13.5rem] font-black uppercase leading-[0.75] tracking-tighter text-white/[0.05] text-right">
            VISION
          </div>
        </div>
      </div>
    </footer>
  );
}
