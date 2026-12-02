import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Cookie,
  ExternalLink,
  FileCheck2,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  CONSENT_MARKETING_SECTIONS,
  CONSENT_PDN_SECTIONS,
  COOKIE_CATEGORIES,
  COOKIE_EVENT_NAME,
  getCookieConsent,
  LEGAL_ENTITY,
  PRIVACY_POLICY_SECTIONS,
  saveCookieConsent,
} from '../data/legalConfig';

const TABS = [
  { id: 'privacy', label: 'Политика ПДн (152-ФЗ)', icon: ShieldCheck },
  { id: 'consent', label: 'Согласие на ПДн', icon: FileCheck2 },
  { id: 'cookies', label: 'Файлы cookie', icon: Cookie },
  { id: 'requisites', label: 'Реквизиты', icon: Building2 },
];

export default function PrivacyPage({ initialTab = 'privacy', onNavigate }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [cookieState, setCookieState] = useState(() => getCookieConsent());
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (TABS.some((t) => t.id === initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const sync = (e) => {
      setCookieState(e?.detail || getCookieConsent());
    };
    window.addEventListener(COOKIE_EVENT_NAME, sync);
    return () => window.removeEventListener(COOKIE_EVENT_NAME, sync);
  }, []);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'privacy' || tabId === 'consent' || tabId === 'cookies' || tabId === 'requisites') {
      onNavigate?.(tabId);
    }
  };

  const handleCookieChoice = (analytics) => {
    const next = saveCookieConsent({ analytics });
    setCookieState(next);
    setSavedNotice(
      analytics
        ? 'Сохранено: разрешены технические и аналитические cookie.'
        : 'Сохранено: активны только строго необходимые технические cookie.'
    );
    window.setTimeout(() => setSavedNotice(''), 3500);
  };

  return (
    <div className="relative z-10 w-full pt-28 pb-20">
      <section className="mx-auto max-w-[72rem] px-5 md:px-10 py-6 md:py-10">
        {/* Back button */}
        <button
          type="button"
          onClick={() => onNavigate?.('home')}
          className="btn-press inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#F9F9F9]/80 hover:border-[#BF56FF] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          На главную
        </button>

        {/* Page Title */}
        <div className="mt-7">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
            ПРАВОВАЯ ИНФОРМАЦИЯ · 152-ФЗ · 38-ФЗ · COOKIE
          </div>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl md:text-6xl font-black uppercase leading-[0.98] text-white">
            Персональные данные <span className="clipped-violet-blue">и политика</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#F9F9F9]/75">
            Официальные документы {LEGAL_ENTITY.shortName} по обработке персональных данных
            (Федеральный закон № 152-ФЗ), отдельные формы согласий и управление файлами cookie.
            Редакция от {LEGAL_ENTITY.effectiveDate}.
          </p>
        </div>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2.5" role="tablist" aria-label="Правовые документы">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTab(t.id)}
                className={`btn-press inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] transition-all ${
                  active
                    ? 'border-[#BF56FF] bg-[#BF56FF] text-black shadow-[0_0_24px_rgba(191,86,255,0.35)]'
                    : 'border-white/15 bg-white/[0.03] text-[#F9F9F9]/80 hover:border-white/40 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Document Card */}
        <article className="glass-panel mt-7 rounded-[1.5rem] p-6 sm:p-9 md:p-12">
          {/* TAB 1: PRIVACY POLICY */}
          {activeTab === 'privacy' && (
            <div className="space-y-8">
              <header className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    Политика обработки персональных данных
                  </h2>
                  <p className="mt-2 font-mono text-xs text-[#828282]">
                    Версия {LEGAL_ENTITY.policyVersion} · Оператор: {LEGAL_ENTITY.shortName}
                  </p>
                </div>
                <a
                  href="./privacy.html"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[#BF56FF] hover:underline shrink-0"
                >
                  Версия для печати / прямая ссылка
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </header>

              {PRIVACY_POLICY_SECTIONS.map((sec) => (
                <section key={sec.num} className="space-y-3">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    <span className="font-mono text-[#BF56FF] mr-2">{sec.num}.</span>
                    {sec.title}
                  </h3>
                  {sec.paragraphs?.map((p, idx) => (
                    <p key={idx} className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                      {p}
                    </p>
                  ))}
                  {sec.bullets && (
                    <ul className="space-y-2 pl-5 list-disc marker:text-[#BF56FF]">
                      {sec.bullets.map((b, idx) => (
                        <li key={idx} className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                  {sec.afterBullets?.map((p, idx) => (
                    <p key={idx} className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          )}

          {/* TAB 2: SEPARATE CONSENT (152-FZ + 38-FZ) */}
          {activeTab === 'consent' && (
            <div className="space-y-10">
              <header className="border-b border-white/10 pb-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#BF56FF]/40 bg-[#BF56FF]/10 px-3 py-1 font-mono text-[11px] text-[#BF56FF]">
                  ОТДЕЛЬНЫЙ ДОКУМЕНТ ПО СТ. 9 152-ФЗ
                </div>
                <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Согласие на обработку персональных данных
                </h2>
                <p className="mt-2 font-mono text-xs text-[#828282]">
                  Версия {LEGAL_ENTITY.consentPdnVersion} · Оформлено отдельно от Политики и иных документов
                </p>
              </header>

              <div className="space-y-7">
                {CONSENT_PDN_SECTIONS.map((sec) => (
                  <section key={sec.title} className="space-y-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                      {sec.title}
                    </h3>
                    {sec.paragraphs?.map((p, idx) => (
                      <p key={idx} className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                        {p}
                      </p>
                    ))}
                    {sec.bullets && (
                      <ul className="space-y-2 pl-5 list-disc marker:text-[#BF56FF]">
                        {sec.bullets.map((b, idx) => (
                          <li key={idx} className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>

              <div className="border-t border-white/10 pt-8 space-y-4">
                {CONSENT_MARKETING_SECTIONS.map((sec) => (
                  <section key={sec.title} className="space-y-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#BF56FF]">
                      {sec.title}
                    </h3>
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                        {p}
                      </p>
                    ))}
                  </section>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: COOKIE POLICY & LIVE PREFERENCES */}
          {activeTab === 'cookies' && (
            <div className="space-y-8">
              <header className="border-b border-white/10 pb-6">
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Политика использования файлов cookie
                </h2>
                <p className="mt-2 font-mono text-xs text-[#828282]">
                  Версия {LEGAL_ENTITY.cookieVersion} · Локальные шрифты и отсутствие зарубежных трекеров
                </p>
              </header>

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#F9F9F9]/80">
                Файлы cookie и локальное хранилище браузера (<code className="text-[#BF56FF]">localStorage</code>) —
                это небольшие фрагменты данных, которые сохраняются на вашем устройстве при посещении Сайта.
                Мы минимизируем собираемые технические данные: все шрифты и медиафайлы размещены локально,
                без обращений к зарубежным CDN или рекламным сетям.
              </p>

              {/* Categories cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COOKIE_CATEGORIES.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-white/15 bg-white/[0.03] p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold uppercase text-white">
                        {cat.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                          cat.required
                            ? 'bg-white/10 text-white'
                            : 'bg-[#BF56FF]/15 text-[#BF56FF]'
                        }`}
                      >
                        {cat.required ? 'Обязательные' : 'По выбору'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#F9F9F9]/75">
                      {cat.purpose}
                    </p>
                    <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-[#828282] space-y-1">
                      <div>Хранилище: {cat.storage}</div>
                      <div>Срок: {cat.retention}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive consent control */}
              <div className="rounded-2xl border border-[#BF56FF]/35 bg-[#BF56FF]/[0.07] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#BF56FF]">
                      Ваши текущие настройки cookie
                    </div>
                    <div className="mt-1 text-sm text-white">
                      {cookieState
                        ? cookieState.analytics
                          ? 'Выбрано: «Принять все» (технические + аналитические)'
                          : 'Выбрано: «Только необходимые» (аналитика отключена)'
                        : 'Настройки ещё не сохранены — выберите предпочтительный режим ниже.'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleCookieChoice(true)}
                    className="btn-press rounded-full border border-[#BF56FF] bg-[#BF56FF] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-black hover:bg-[#d284ff] transition-colors"
                  >
                    Принять все
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCookieChoice(false)}
                    className="btn-press rounded-full border border-white/25 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:border-white/60 transition-colors"
                  >
                    Только необходимые
                  </button>
                </div>

                {savedNotice && (
                  <div className="inline-flex items-center gap-2 text-xs text-[#BF56FF]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{savedNotice}</span>
                  </div>
                )}
              </div>

              <p className="text-xs sm:text-sm leading-relaxed text-[#828282]">
                Вы также можете в любой момент удалить сохранённые cookie или запретить их запись в настройках
                вашего браузера (Chrome, Яндекс Браузер, Safari, Firefox, Edge).
              </p>
            </div>
          )}

          {/* TAB 4: REQUISITES & DATA PROTECTION CONTACTS */}
          {activeTab === 'requisites' && (
            <div className="space-y-8">
              <header className="border-b border-white/10 pb-6">
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Реквизиты Оператора персональных данных
                </h2>
                <p className="mt-2 font-mono text-xs text-[#828282]">
                  Сведения о юридическом лице и контакты для обращений по 152-ФЗ
                </p>
              </header>

              <div className="divide-y divide-white/10 rounded-2xl border border-white/15 bg-white/[0.02]">
                {[
                  ['Полное наименование', LEGAL_ENTITY.fullName],
                  ['Краткое наименование', LEGAL_ENTITY.shortName],
                  ['Генеральный директор', LEGAL_ENTITY.director],
                  ['ИНН', LEGAL_ENTITY.inn],
                  ['КПП', LEGAL_ENTITY.kpp],
                  ['ОГРН', LEGAL_ENTITY.ogrn],
                  ['Юридический и фактический адрес', LEGAL_ENTITY.legalAddress],
                  ['Сайт', LEGAL_ENTITY.siteDomain],
                  ['Email для обращений по ПДн', LEGAL_ENTITY.privacyEmail],
                  ['Контактный телефон', LEGAL_ENTITY.phoneDisplay],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-1 sm:grid-cols-[16rem_1fr] gap-1 sm:gap-4 px-5 py-3.5 text-sm"
                  >
                    <span className="font-mono text-xs uppercase tracking-[0.08em] text-[#828282] self-center">
                      {label}
                    </span>
                    <span className="text-white font-medium break-words">{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-display text-base font-bold uppercase text-white">
                    Запрос на удаление данных или отзыв согласия
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#F9F9F9]/75">
                    Направьте письмо с темой «Персональные данные / Отзыв согласия» — ответим и
                    исполним требование в срок не позднее 10 рабочих дней (ст. 20–21 152-ФЗ).
                  </p>
                </div>
                <a
                  href={`${LEGAL_ENTITY.privacyEmailHref}?subject=%D0%9F%D0%B5%D1%80%D1%81%D0%BE%D0%BD%D0%B0%D0%BB%D1%8C%D0%BD%D1%8B%D0%B5%20%D0%B4%D0%B0%D0%BD%D0%BD%D1%8B%D0%B5%20%2F%20%D0%9E%D1%82%D0%B7%D1%8B%D0%B2%20%D1%81%D0%BE%D0%B3%D0%BB%D0%B0%D1%81%D0%B8%D1%8F`}
                  className="btn-press inline-flex items-center gap-2 rounded-full border border-[#BF56FF] bg-[#BF56FF]/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#BF56FF] hover:text-black transition-colors shrink-0"
                >
                  <Mail className="h-4 w-4" />
                  Написать Оператору
                </a>
              </div>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
