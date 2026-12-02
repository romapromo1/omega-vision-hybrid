import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import {
  COOKIE_OPEN_EVENT,
  getCookieConsent,
  saveCookieConsent,
} from '../data/legalConfig';

export default function CookieBanner({ onNavigate }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getCookieConsent();
    let timer = null;
    if (!existing) {
      timer = window.setTimeout(() => setVisible(true), 1200);
    }

    const handleForceOpen = () => setVisible(true);
    window.addEventListener(COOKIE_OPEN_EVENT, handleForceOpen);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener(COOKIE_OPEN_EVENT, handleForceOpen);
    };
  }, []);

  const handleChoice = (analytics) => {
    saveCookieConsent({ analytics });
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      data-no-fluid
      role="dialog"
      aria-live="polite"
      aria-label="Уведомление об использовании файлов cookie"
      className="fixed bottom-4 left-4 right-4 z-[70] mx-auto max-w-[68rem]"
    >
      <div className="rounded-2xl border border-white/15 bg-[#0c0c12]/92 px-5 py-4 sm:px-6 sm:py-4 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 text-xs sm:text-[13px] leading-relaxed text-[#F9F9F9]/85">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#BF56FF]/40 bg-[#BF56FF]/15 text-[#BF56FF]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              Мы используем технические файлы cookie и локальное хранилище браузера для стабильной
              работы сайта, а также (только с вашего согласия) обезличенную аналитику согласно{' '}
              <button
                type="button"
                onClick={() => onNavigate?.('privacy')}
                className="text-[#BF56FF] underline underline-offset-2 hover:text-white transition-colors"
              >
                Политике ПДн (152-ФЗ)
              </button>{' '}
              и{' '}
              <button
                type="button"
                onClick={() => onNavigate?.('cookies')}
                className="text-[#BF56FF] underline underline-offset-2 hover:text-white transition-colors"
              >
                Политике cookie
              </button>
              .
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 lg:pl-0">
            <button
              type="button"
              onClick={() => handleChoice(false)}
              className="btn-press rounded-full border border-white/20 bg-white/[0.04] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F9F9F9]/90 hover:border-white/50 hover:text-white transition-colors"
            >
              Только необходимые
            </button>
            <button
              type="button"
              onClick={() => handleChoice(true)}
              className="btn-press rounded-full border border-[#BF56FF] bg-[#BF56FF] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-black hover:bg-[#d284ff] transition-colors"
            >
              Принять все
            </button>
            <button
              type="button"
              onClick={() => handleChoice(false)}
              aria-label="Закрыть и оставить только необходимые cookie"
              title="Закрыть (только необходимые cookie)"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#828282] hover:border-white/40 hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
