import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';
import MediaSlot from '../components/MediaSlot';
import OmegaDoorwaySVG from '../components/OmegaDoorwaySVG';
import {
  CALC_ADDONS,
  CALC_CITIES,
  CALC_PACKAGES,
  CALC_VENUES,
  CONTACT,
  formatRub,
  getDailyRate,
} from '../data/omegaHybridData';

const STEP_LABELS = ['Город', 'Площадка', 'Пакет', 'Срок', 'Модули и смета'];

export default function BriefPage({ onPlayReel }) {
  const [step, setStep] = useState(0);
  const [cityId, setCityId] = useState('moscow');
  const [customCity, setCustomCity] = useState('');
  const [venueId, setVenueId] = useState('expo');
  const [packageId, setPackageId] = useState('standard');
  const [days, setDays] = useState(3);
  const [addons, setAddons] = useState(['ai-photo']);
  const [contactForm, setContactForm] = useState({ name: '', phone: '', comment: '' });
  const [sent, setSent] = useState(false);

  const selectedCity = CALC_CITIES.find((c) => c.id === cityId) || CALC_CITIES[0];
  const selectedVenue = CALC_VENUES.find((v) => v.id === venueId) || CALC_VENUES[0];
  const selectedPkg = CALC_PACKAGES.find((p) => p.id === packageId) || CALC_PACKAGES[0];

  const pricing = useMemo(() => {
    const { rate, discount } = getDailyRate(days);
    const rentalTotal = rate * days;
    const addonsTotal = addons.reduce((sum, id) => {
      const found = CALC_ADDONS.find((a) => a.id === id);
      return sum + (found ? found.price : 0);
    }, 0);
    const total = rentalTotal + selectedPkg.prodCost + addonsTotal;
    return { rate, discount, rentalTotal, addonsTotal, total };
  }, [days, selectedPkg, addons]);

  const toggleAddon = (id) => {
    setAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectVenue = (v) => {
    setVenueId(v.id);
    setPackageId(v.recPkg);
    setDays(v.recDays);
  };

  const submitBrief = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.phone.trim()) return;
    setSent(true);
  };

  return (
    <div className="relative z-10 w-full pt-28 pb-20">
      {/* Top Editorial Hero (matching /brief) */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
              STEP-BY-STEP КОНФИГУРАТОР И БРИФ
            </div>
            <h1 className="mt-3 font-display text-4xl sm:text-6xl font-black uppercase leading-[0.95] text-white">
              Давайте создадим <span className="clipped-violet-blue">магию!</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-[#F9F9F9]/80">
              Соберите конфигурацию VisionBox 86″ 4K за 5 простых шагов: мы сразу покажем ставку аренды с учётом скидки за срок (−20% / −30%) и ориентир бюджета под ключ.
            </p>
          </div>

          <div className="flex items-center justify-between gap-6 glass-panel rounded-2xl p-4">
            <div className="w-28 shrink-0">
              <MediaSlot
                image="./media/visionbox-black-monolith.jpg"
                alt="VisionBox 86 4K"
                badge="REEL"
                aspectClass="aspect-[9/14]"
                compact
                onPlay={() =>
                  onPlayReel?.({
                    title: 'VisionBox 86″ 4K — как проходит запуск на площадке',
                    subtitle: 'Монтаж 1–2 часа, настройка контента, техподдержка на протяжении всего события.',
                    image: './media/visionbox-black-monolith.jpg',
                    duration: '0:45',
                  })
                }
              />
            </div>
            <div className="flex-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#828282]">
                ПРЯМОЙ КОНТАКТ
              </div>
              <div className="mt-1 font-display text-base font-bold text-white">
                {CONTACT.person}
              </div>
              <a
                href={CONTACT.phoneHref}
                className="mt-1 block font-mono text-sm text-[#BF56FF] tabular-nums hover:underline"
              >
                {CONTACT.phoneDisplay}
              </a>
            </div>
            <OmegaDoorwaySVG variant="purple" className="hidden sm:block w-20 h-16 shrink-0" />
          </div>
        </div>
      </section>

      {/* Step-by-Step Wizard */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10">
        <div className="glass-panel rounded-[1.5rem] p-5 sm:p-8 md:p-10">
          {/* Step Progress Bar */}
          <div className="flex flex-wrap items-center gap-2 pb-7 border-b border-white/10">
            {STEP_LABELS.map((lbl, idx) => {
              const active = step === idx;
              const done = step > idx;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`btn-press flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border border-[#BF56FF] bg-[#BF56FF] text-black font-semibold'
                      : done
                        ? 'border border-white/25 bg-white/10 text-white'
                        : 'border border-white/10 bg-white/[0.03] text-[#828282]'
                  }`}
                >
                  <span className="font-mono text-[10px] tabular-nums">0{idx + 1}</span>
                  <span>{lbl}</span>
                </button>
              );
            })}
          </div>

          {/* Step Body */}
          <div className="py-8 min-h-[20rem]">
            {step === 0 && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Шаг 1. Выберите город площадки
                </h2>
                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {CALC_CITIES.map((c) => {
                    const active = cityId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCityId(c.id)}
                        className={`btn-press rounded-2xl border p-5 text-left transition-colors ${
                          active
                            ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                            : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                        }`}
                      >
                        <div className="font-display text-lg font-bold text-white">{c.label}</div>
                        <p className="mt-2 text-xs leading-relaxed text-[#F9F9F9]/75">{c.desc}</p>
                      </button>
                    );
                  })}
                </div>
                {selectedCity.custom && (
                  <div className="mt-5 max-w-md border-b border-white/25 pb-2">
                    <input
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      placeholder="Укажите город проведения"
                      className="w-full bg-transparent py-2 text-white placeholder-[#828282] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Шаг 2. Формат площадки или задачи
                </h2>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {CALC_VENUES.map((v) => {
                    const active = venueId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVenue(v)}
                        className={`btn-press rounded-2xl border p-5 text-left transition-colors ${
                          active
                            ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                            : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                        }`}
                      >
                        <div className="font-display text-base font-bold uppercase text-white">
                          {v.label}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#F9F9F9]/75">{v.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Шаг 3. Уровень пакета под ключ
                </h2>
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {CALC_PACKAGES.map((pkg) => {
                    const active = packageId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setPackageId(pkg.id)}
                        className={`btn-press rounded-2xl border p-5 text-left transition-colors ${
                          active
                            ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                            : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-display text-lg font-bold uppercase text-white">
                            {pkg.name}
                          </div>
                          <span className="font-mono text-xs text-[#BF56FF] tabular-nums">
                            от {formatRub(pkg.from)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#F9F9F9]/75">{pkg.sub}</p>
                        <ul className="mt-3 space-y-1 text-xs text-[#828282]">
                          {pkg.items.map((it) => (
                            <li key={it}>• {it}</li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Шаг 4. Срок размещения
                </h2>
                <p className="mt-2 text-sm text-[#828282]">
                  При аренде от 3 суток действует скидка 20% (72 000 ₽/сут), от 5 суток — 30% (63 000 ₽/сут).
                </p>

                <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[1, 2, 3, 5, 7, 10, 14, 30].map((d) => {
                    const { rate, discount } = getDailyRate(d);
                    const active = days === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDays(d)}
                        className={`btn-press rounded-2xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                            : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                        }`}
                      >
                        <div className="font-display text-lg font-bold text-white tabular-nums">
                          {d} {d === 1 ? 'сутки' : d < 5 ? 'суток' : 'суток'}
                        </div>
                        <div className="mt-1 font-mono text-xs text-[#BF56FF] tabular-nums">
                          {formatRub(rate)}/сут
                        </div>
                        {discount > 0 && (
                          <div className="mt-1 font-mono text-[10px] text-[#FFFF00]">
                            Скидка −{discount}%
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    Шаг 5. Дополнительные модули контента
                  </h2>
                  <div className="mt-5 space-y-2.5">
                    {CALC_ADDONS.map((addon) => {
                      const checked = addons.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`btn-press flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                            checked
                              ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                              : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                                checked
                                  ? 'border-[#BF56FF] bg-[#BF56FF] text-black'
                                  : 'border-white/30'
                              }`}
                            >
                              {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </span>
                            <div>
                              <div className="text-sm font-semibold text-white">{addon.label}</div>
                              <div className="text-xs text-[#828282]">{addon.summary}</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono text-xs font-semibold text-white tabular-nums">
                              +{formatRub(addon.price)}
                            </div>
                            <div className="font-mono text-[10px] text-[#828282]">{addon.days}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Final Estimate Card + Submit Brief */}
                <div className="rounded-2xl border border-white/15 bg-black/55 p-6">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#BF56FF]">
                    ИТОГОВАЯ ОЦЕНКА ПРОЕКТА
                  </div>
                  <div className="mt-2 font-display text-3xl sm:text-4xl font-black text-white tabular-nums">
                    {selectedCity.custom ? 'По запросу (логистика)' : formatRub(pricing.total)}
                  </div>
                  <div className="mt-4 space-y-2 border-y border-white/10 py-3 text-xs text-[#F9F9F9]/80">
                    <div className="flex justify-between">
                      <span>Город:</span>
                      <span className="font-medium text-white">
                        {selectedCity.custom && customCity ? customCity : selectedCity.label}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Площадка:</span>
                      <span className="font-medium text-white">{selectedVenue.label}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Пакет:</span>
                      <span className="font-medium text-white">{selectedPkg.name}</span>
                    </div>
                    <div className="flex justify-between tabular-nums">
                      <span>Аренда ({days} сут × {formatRub(pricing.rate)}):</span>
                      <span className="font-medium text-white">{formatRub(pricing.rentalTotal)}</span>
                    </div>
                  </div>

                  {!sent ? (
                    <form onSubmit={submitBrief} className="mt-5 space-y-4">
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="Ваше имя и бренд *"
                        className="w-full border-b border-white/25 bg-transparent py-2 text-sm text-white placeholder-[#828282] focus:border-[#BF56FF] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        placeholder="Телефон или @telegram *"
                        className="w-full border-b border-white/25 bg-transparent py-2 text-sm text-white placeholder-[#828282] focus:border-[#BF56FF] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="btn-press w-full rounded-full border border-[#F9F9F9] bg-white/10 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
                      >
                        Отправить смету Роману Михайлову
                      </button>
                    </form>
                  ) : (
                    <div className="mt-5 rounded-xl border border-[#BF56FF]/40 bg-[#BF56FF]/10 p-4">
                      <CheckCircle2 className="h-6 w-6 text-[#BF56FF]" />
                      <div className="mt-2 font-display text-sm font-bold uppercase text-white">
                        Бриф передан!
                      </div>
                      <p className="mt-1 text-xs text-[#F9F9F9]/80">
                        Мы свяжемся по контакту {contactForm.phone} и подготовим первый концепт за 1 день.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between border-t border-white/10 pt-6">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="btn-press inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-white disabled:opacity-30 hover:border-white/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Назад
            </button>

            <div className="font-mono text-xs text-[#828282] tabular-nums">
              {selectedCity.custom ? 'Индивидуальный расчёт' : `Текущая смета: ${formatRub(pricing.total)}`}
            </div>

            {step < STEP_LABELS.length - 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEP_LABELS.length - 1, s + 1))}
                className="btn-press inline-flex items-center gap-2 rounded-full border border-[#BF56FF] bg-[#BF56FF] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-black hover:bg-[#d284ff]"
              >
                Далее
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
