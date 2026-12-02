import React, { useMemo, useState } from 'react';
import { Plus, X, CheckCircle2, ArrowLeft, ArrowRight, Pencil } from 'lucide-react';
import MediaSlot from '../components/MediaSlot';
import OmegaDoorwaySVG from '../components/OmegaDoorwaySVG';
import ConsentCheckboxes from '../components/ConsentCheckboxes';
import {
  CALC_ADDONS,
  CALC_CITIES,
  CALC_VENUES,
  CONTACT,
  formatRub,
  getDailyRate,
} from '../data/omegaHybridData';
import { LEGAL_ENTITY } from '../data/legalConfig';

const STEP_LABELS = ['Город', 'Площадка', 'Модули', 'Срок', 'Монтаж', 'Смета'];
const DURATION_OPTIONS = [1, 2, 3, 5, 7, 10];
const INSTALL_OPTIONS = [
  { id: '1d', label: '1 сутки', hint: 'Стандартный заезд и пусконаладка за 1–2 часа' },
  { id: '2d', label: '2 суток', hint: 'Ночной/ранний заезд, декор и репетиция сцены' },
  { id: 'custom', label: 'Другое', hint: 'Нестандартный график площадки или несколько окон' },
];

export default function BriefPage({ onPlayReel }) {
  const [step, setStep] = useState(0);
  const [cityId, setCityId] = useState('moscow');
  const [customCity, setCustomCity] = useState('');
  const [venueId, setVenueId] = useState('expo');
  const [onlyRental, setOnlyRental] = useState(true);
  const [addons, setAddons] = useState([]);
  const [customAddonEnabled, setCustomAddonEnabled] = useState(false);
  const [customAddonText, setCustomAddonText] = useState('');
  const [days, setDays] = useState(3);
  const [installId, setInstallId] = useState('1d');
  const [customInstallText, setCustomInstallText] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', phone: '', comment: '', website: '' });
  const [consentPdn, setConsentPdn] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [leadCode, setLeadCode] = useState('');
  const [sent, setSent] = useState(false);

  const selectedCity = CALC_CITIES.find((c) => c.id === cityId) || CALC_CITIES[0];
  const selectedVenue = CALC_VENUES.find((v) => v.id === venueId) || CALC_VENUES[0];
  const selectedInstall = INSTALL_OPTIONS.find((opt) => opt.id === installId) || INSTALL_OPTIONS[0];
  const selectedAddonsList = useMemo(
    () => CALC_ADDONS.filter((a) => addons.includes(a.id)),
    [addons]
  );

  const pricing = useMemo(() => {
    const { rate, discount, specialTerms } = getDailyRate(days);
    const rentalTotal = specialTerms ? 0 : rate * days;
    const addonsTotal = selectedAddonsList.reduce((sum, a) => sum + a.price, 0);
    const total = rentalTotal + addonsTotal;
    return { rate, discount, specialTerms, rentalTotal, addonsTotal, total };
  }, [days, selectedAddonsList]);

  const installDisplay =
    installId === 'custom'
      ? customInstallText.trim()
        ? `Другое: ${customInstallText.trim()}`
        : 'Другое'
      : selectedInstall.label;

  const toggleOnlyRental = () => {
    setOnlyRental((prev) => {
      const next = !prev;
      if (next) {
        setAddons([]);
        setCustomAddonEnabled(false);
      }
      return next;
    });
  };

  const toggleAddon = (id) => {
    setOnlyRental(false);
    setAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCustomAddon = () => {
    setOnlyRental(false);
    setCustomAddonEnabled((v) => !v);
  };

  const handleSelectVenue = (v) => {
    setVenueId(v.id);
    setDays(v.recDays);
  };

  const submitBrief = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.phone.trim() || submitting) return;
    if (!consentPdn) {
      setConsentError(true);
      return;
    }
    setConsentError(false);
    setSubmitError('');
    setSubmitting(true);

    const modulesList = onlyRental
      ? ['Только аренда VISIONBOX']
      : [
          ...selectedAddonsList.map((a) => a.label),
          ...(customAddonEnabled
            ? [`Своё / кастом${customAddonText.trim() ? `: ${customAddonText.trim()}` : ''}`]
            : []),
        ];

    const cityLabel = selectedCity.custom
      ? customCity.trim()
        ? `${selectedCity.label} (${customCity.trim()})`
        : selectedCity.label
      : selectedCity.label;

    try {
      const resp = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'calculator',
          name: contactForm.name.trim(),
          contact: contactForm.phone.trim(),
          format: selectedVenue.label,
          message: contactForm.comment.trim(),
          website: contactForm.website,
          estimate: {
            city: cityLabel,
            venue: selectedVenue.label,
            days: `${days} сут.`,
            install: installDisplay,
            modules: modulesList,
            headline: formatEstimateHeadline(),
          },
          consentPdn: true,
          consentPdnVersion: LEGAL_ENTITY.consentPdnVersion,
          consentMarketing,
          consentMarketingVersion: consentMarketing ? LEGAL_ENTITY.consentMarketingVersion : null,
          acceptedAt: new Date().toISOString(),
          pageUrl: window.location.href,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Не удалось отправить смету. Попробуйте позже.');
      }
      setLeadCode(data.leadCode || '');
      setSent(true);
    } catch (err) {
      setSubmitError(err?.message || 'Ошибка соединения. Свяжитесь с нами по телефону или почте.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatEstimateHeadline = () => {
    if (selectedCity.custom) return 'По запросу (логистика)';
    if (pricing.specialTerms) {
      if (pricing.addonsTotal > 0 || customAddonEnabled) {
        return customAddonEnabled ? 'Спецусловия + кастом' : 'Спецусловия (−50%+)';
      }
      return 'Спецусловия (−50%+)';
    }
    return `от ${formatRub(pricing.total)}${customAddonEnabled ? ' + кастом' : ''}`;
  };

  return (
    <div className="relative z-10 w-full pt-28 pb-20">
      {/* Top Editorial Hero */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
              STEP-BY-STEP КАЛЬКУЛЯТОР ПРОЕКТА
            </div>
            <h1 className="mt-3 font-display text-4xl sm:text-6xl font-black uppercase leading-[0.95] text-white">
              Расчёт стоимости <span className="clipped-violet-blue">проекта</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-[#F9F9F9]/80">
              Соберите конфигурацию VisionBox 86″ 4K за 6 простых шагов: смета справа обновляется в реальном времени с учётом скидки за срок (−20% / −30% / −40% и от −50% при аренде от 10 суток).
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

      {/* Step-by-Step Calculator with Persistent Right Estimate */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10">
        <div className="glass-panel rounded-[1.5rem] p-5 sm:p-8 md:p-10">
          {/* 6-Step Progress Bar */}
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
                      ? 'border border-[#BF56FF] bg-[#BF56FF] text-black font-bold'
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

          {/* Persistent 2-Column Body: Left Active Step + Right Live Estimate */}
          <div className="py-8 grid grid-cols-1 lg:grid-cols-[1.18fr_0.82fr] gap-8 items-start">
            {/* Left Column: Current Step Controls */}
            <div className="min-h-[22rem]">
              {step === 0 && (
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    Шаг 1. Выберите город площадки
                  </h2>
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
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
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    Шаг 3. Модули и развлекательные механики
                  </h2>
                  <p className="mt-2 text-sm text-[#828282]">
                    Выберите базовую аренду VISIONBOX или добавьте интерактивные модули кнопкой «+».
                  </p>

                  <div className="mt-5 space-y-2.5">
                    {/* 1st Item: Только аренда VISIONBOX (no price displayed) */}
                    <button
                      type="button"
                      onClick={toggleOnlyRental}
                      aria-pressed={onlyRental}
                      className={`btn-press flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                        onlyRental
                          ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                          : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all ${
                            onlyRental
                              ? 'border-[#BF56FF] bg-[#BF56FF] text-black'
                              : 'border-white/30 bg-white/5 text-white hover:border-[#BF56FF]'
                          }`}
                        >
                          {onlyRental ? (
                            <X className="h-3.5 w-3.5 stroke-[2.75]" />
                          ) : (
                            <Plus className="h-4 w-4 stroke-[2.5]" />
                          )}
                        </span>
                        <div>
                          <div className="text-sm font-bold uppercase tracking-[0.04em] text-white">
                            Только аренда VISIONBOX
                          </div>
                          <div className="text-xs text-[#828282]">
                            VisionBox 86″ 4K · RTX 5090 под ваш готовый контент
                          </div>
                        </div>
                      </div>
                    </button>

                    {/* Standard Modules & Interactive Mechanics */}
                    {CALC_ADDONS.map((addon) => {
                      const checked = addons.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          aria-pressed={checked}
                          className={`btn-press flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                            checked
                              ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                              : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                          }`}
                        >
                          <div className="flex items-center gap-3.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all ${
                                checked
                                  ? 'border-[#BF56FF] bg-[#BF56FF] text-black'
                                  : 'border-white/30 bg-white/5 text-white hover:border-[#BF56FF]'
                              }`}
                            >
                              {checked ? (
                                <X className="h-3.5 w-3.5 stroke-[2.75]" />
                              ) : (
                                <Plus className="h-4 w-4 stroke-[2.5]" />
                              )}
                            </span>
                            <div>
                              <div className="text-sm font-semibold text-white">{addon.label}</div>
                              <div className="text-xs text-[#828282]">{addon.summary}</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono text-xs font-semibold text-white tabular-nums">
                              от {formatRub(addon.price)}
                            </div>
                            <div className="font-mono text-[10px] text-[#828282]">{addon.days}</div>
                          </div>
                        </button>
                      );
                    })}

                    {/* Custom Module Row */}
                    <div
                      onClick={toggleCustomAddon}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleCustomAddon();
                        }
                      }}
                      aria-pressed={customAddonEnabled}
                      className={`btn-press flex w-full items-start justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                        customAddonEnabled
                          ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                          : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                      }`}
                    >
                      <div className="flex flex-1 items-start gap-3.5 min-w-0">
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all ${
                            customAddonEnabled
                              ? 'border-[#BF56FF] bg-[#BF56FF] text-black'
                              : 'border-white/30 bg-white/5 text-white hover:border-[#BF56FF]'
                          }`}
                        >
                          {customAddonEnabled ? (
                            <X className="h-3.5 w-3.5 stroke-[2.75]" />
                          ) : (
                            <Plus className="h-4 w-4 stroke-[2.5]" />
                          )}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-white">Своё / кастом</div>
                          <input
                            type="text"
                            value={customAddonText}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setCustomAddonText(e.target.value)}
                            placeholder="Опишите свою механику или задачу..."
                            className="mt-1.5 w-full border-b border-white/25 bg-transparent pb-1 text-xs text-white placeholder-[#828282] focus:border-[#BF56FF] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="text-right shrink-0 pt-0.5">
                        <div className="font-mono text-xs font-semibold text-white">
                          По запросу
                        </div>
                        <div className="font-mono text-[10px] text-[#828282]">индивидуально</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    Шаг 4. Срок размещения
                  </h2>
                  <p className="mt-2 text-sm text-[#828282]">
                    От 3 суток — скидка 20% (72 000 ₽/сут), от 5 суток — 30% (63 000 ₽/сут), на 7 суток — 40% (54 000 ₽/сут), от 10 суток — специальные условия (скидка от 50% и выше).
                  </p>

                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {DURATION_OPTIONS.map((d) => {
                      const { rate, discount, specialTerms } = getDailyRate(d);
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
                            {specialTerms ? 'От 10 суток' : `${d} ${d === 1 ? 'сутки' : 'суток'}`}
                          </div>
                          <div className="mt-1 font-mono text-xs text-[#BF56FF] tabular-nums">
                            {specialTerms
                              ? 'Получите специальные условия'
                              : `${formatRub(rate)}/сут`}
                          </div>
                          {(discount > 0 || specialTerms) && (
                            <div className="mt-1 font-mono text-[10px] text-[#FFFF00]">
                              {specialTerms
                                ? 'Скидка от 50% и выше'
                                : `Скидка −${discount}%`}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Inline Setup/Mounting Duration Clarification inside Сроки */}
                  <div className="mt-7 border-t border-white/10 pt-5">
                    <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#BF56FF]">
                      Уточнение срока на монтаж
                    </div>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {INSTALL_OPTIONS.map((opt) => {
                        const active = installId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setInstallId(opt.id)}
                            className={`btn-press rounded-xl border p-3.5 text-left transition-colors ${
                              active
                                ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                                : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                            }`}
                          >
                            <div className="font-display text-sm font-bold text-white">{opt.label}</div>
                            <div className="mt-1 text-[11px] text-[#828282]">{opt.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                    {installId === 'custom' && (
                      <div className="mt-4 max-w-md border-b border-white/25 pb-2">
                        <input
                          type="text"
                          value={customInstallText}
                          onChange={(e) => setCustomInstallText(e.target.value)}
                          placeholder="Укажите желаемый срок или окно монтажа..."
                          className="w-full bg-transparent py-1.5 text-sm text-white placeholder-[#828282] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    Шаг 5. Монтаж на площадке
                  </h2>
                  <p className="mt-2 text-sm text-[#828282]">
                    Укажите время застройки и заезда на площадку. Сама установка VisionBox 86″ занимает 1–2 часа под ключ от обычной розетки 220 В.
                  </p>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {INSTALL_OPTIONS.map((opt) => {
                      const active = installId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setInstallId(opt.id)}
                          className={`btn-press rounded-2xl border p-5 text-left transition-colors ${
                            active
                              ? 'border-[#BF56FF] bg-[#BF56FF]/15'
                              : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                          }`}
                        >
                          <div className="font-display text-lg font-bold text-white">{opt.label}</div>
                          <p className="mt-2 text-xs leading-relaxed text-[#F9F9F9]/75">{opt.hint}</p>
                        </button>
                      );
                    })}
                  </div>

                  {installId === 'custom' && (
                    <div className="mt-5 max-w-md border-b border-white/25 pb-2">
                      <input
                        type="text"
                        value={customInstallText}
                        onChange={(e) => setCustomInstallText(e.target.value)}
                        placeholder="Опишите график заезда и монтажа..."
                        className="w-full bg-transparent py-2 text-white placeholder-[#828282] focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#F9F9F9]/75">
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#BF56FF]">
                        Габариты
                      </div>
                      <div className="mt-1 text-white font-medium">1,3 × 0,6 м · высота 2,2 м</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#BF56FF]">
                        Питание
                      </div>
                      <div className="mt-1 text-white font-medium">Обычная розетка 220 В / 1,2 кВт</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#BF56FF]">
                        Поддержка
                      </div>
                      <div className="mt-1 text-white font-medium">Инженер и декларация 24/7</div>
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    Шаг 6. Проверка сметы и заявка
                  </h2>
                  <p className="mt-2 text-sm text-[#828282]">
                    Все выбранные параметры собраны в смете справа. Нажмите на любой пункт ниже, чтобы скорректировать конфигурацию, или отправьте смету напрямую.
                  </p>

                  <div className="mt-6 space-y-2.5">
                    {[
                      {
                        stepIdx: 0,
                        label: 'Город площадки',
                        val: selectedCity.custom && customCity ? customCity : selectedCity.label,
                      },
                      { stepIdx: 1, label: 'Формат площадки', val: selectedVenue.label },
                      {
                        stepIdx: 2,
                        label: 'Модули и механики',
                        val: onlyRental
                          ? 'Только аренда VISIONBOX'
                          : selectedAddonsList.length > 0 || customAddonEnabled
                            ? [
                                ...selectedAddonsList.map((a) => a.label),
                                ...(customAddonEnabled
                                  ? [
                                      `Своё / кастом${
                                        customAddonText.trim() ? `: ${customAddonText.trim()}` : ''
                                      }`,
                                    ]
                                  : []),
                              ].join(', ')
                            : 'Не выбраны',
                      },
                      {
                        stepIdx: 3,
                        label: 'Срок размещения',
                        val: pricing.specialTerms
                          ? 'От 10 суток (спецусловия −50%+)'
                          : `${days} ${days === 1 ? 'сутки' : 'суток'} · ${formatRub(pricing.rate)}/сут`,
                      },
                      { stepIdx: 4, label: 'Монтаж', val: installDisplay },
                    ].map((row) => (
                      <button
                        key={row.label}
                        type="button"
                        onClick={() => setStep(row.stepIdx)}
                        className="btn-press flex w-full items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3 text-left transition-colors hover:border-[#BF56FF]/70"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282]">
                            0{row.stepIdx + 1} · {row.label}
                          </div>
                          <div className="mt-0.5 truncate text-sm font-semibold text-white">
                            {row.val}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#BF56FF] shrink-0">
                          <Pencil className="h-3 w-3" />
                          Изменить
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Always-Visible Live Estimate Card */}
            <aside className="rounded-2xl border border-white/15 bg-black/55 p-6 lg:sticky lg:top-28">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#BF56FF]">
                СМЕТА · ИТОГОВАЯ ОЦЕНКА ПРОЕКТА
              </div>
              <div className="mt-2 font-display text-3xl sm:text-4xl font-black text-white tabular-nums">
                {formatEstimateHeadline()}
              </div>

              <div className="mt-4 space-y-2 border-y border-white/10 py-3 text-xs text-[#F9F9F9]/80">
                <div className="flex justify-between gap-2">
                  <span>Город:</span>
                  <span className="font-medium text-white text-right">
                    {selectedCity.custom && customCity ? customCity : selectedCity.label}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Площадка:</span>
                  <span className="font-medium text-white text-right">{selectedVenue.label}</span>
                </div>
                <div className="flex justify-between gap-2 tabular-nums">
                  <span>
                    {pricing.specialTerms
                      ? 'Аренда (От 10 суток):'
                      : `Аренда (${days} сут × ${formatRub(pricing.rate)}):`}
                  </span>
                  <span className="font-medium text-white text-right">
                    {pricing.specialTerms
                      ? 'Скидка от 50% и выше'
                      : formatRub(pricing.rentalTotal)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Монтаж:</span>
                  <span className="font-medium text-white text-right">{installDisplay}</span>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#BF56FF]">
                    Модули и механики
                  </div>
                  {onlyRental ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#F9F9F9]/90">+ Только аренда VISIONBOX</span>
                    </div>
                  ) : selectedAddonsList.length > 0 || customAddonEnabled ? (
                    <>
                      {selectedAddonsList.map((addon) => (
                        <div
                          key={addon.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-[#F9F9F9]/90 truncate">+ {addon.label}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-medium text-white tabular-nums">
                              от {formatRub(addon.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleAddon(addon.id)}
                              aria-label={`Удалить модуль ${addon.label}`}
                              className="flex h-4 w-4 items-center justify-center rounded-full border border-white/25 text-[#828282] hover:border-[#BF56FF] hover:text-white transition-colors"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {customAddonEnabled && (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#F9F9F9]/90 truncate">
                            + Своё / кастом
                            {customAddonText.trim() ? `: ${customAddonText.trim()}` : ''}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-medium text-white">
                              По запросу
                            </span>
                            <button
                              type="button"
                              onClick={() => setCustomAddonEnabled(false)}
                              aria-label="Удалить кастомный модуль"
                              className="flex h-4 w-4 items-center justify-center rounded-full border border-white/25 text-[#828282] hover:border-[#BF56FF] hover:text-white transition-colors"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-[11px] text-[#828282]">
                      Выберите пункты на шаге 3 кнопкой «+»
                    </div>
                  )}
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
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={contactForm.website}
                    onChange={(e) => setContactForm({ ...contactForm, website: e.target.value })}
                    className="hidden"
                  />
                  <ConsentCheckboxes
                    idPrefix="brief-calc"
                    compact
                    consentPdn={consentPdn}
                    onChangePdn={(val) => {
                      setConsentPdn(val);
                      if (val) setConsentError(false);
                    }}
                    consentMarketing={consentMarketing}
                    onChangeMarketing={setConsentMarketing}
                    showError={consentError}
                  />
                  {submitError && (
                    <p className="text-[11px] text-[#ff7ab8]">{submitError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-press w-full rounded-full border border-[#F9F9F9] bg-white/10 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00] disabled:opacity-50"
                  >
                    {submitting ? 'Отправка...' : 'Отправить смету Роману Михайлову'}
                  </button>
                  <p className="text-[10px] leading-relaxed text-[#828282]">
                    Предварительный расчёт носит информационный характер и не является публичной
                    офертой (ст. 437 ГК РФ).
                  </p>
                </form>
              ) : (
                <div className="mt-5 rounded-xl border border-[#BF56FF]/40 bg-[#BF56FF]/10 p-4">
                  <CheckCircle2 className="h-6 w-6 text-[#BF56FF]" />
                  <div className="mt-2 font-display text-sm font-bold uppercase text-white">
                    Расчёт передан!
                  </div>
                  {leadCode && (
                    <div className="mt-1 font-mono text-[11px] text-[#BF56FF]">
                      Номер расчёта: {leadCode}
                    </div>
                  )}
                  <p className="mt-1 text-xs text-[#F9F9F9]/80">
                    Мы свяжемся по контакту {contactForm.phone} и подготовим первый концепт за 1 день.
                  </p>
                </div>
              )}
            </aside>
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
              Шаг {step + 1} из {STEP_LABELS.length}
            </div>

            {step < STEP_LABELS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEP_LABELS.length - 1, s + 1))}
                className="btn-press inline-flex items-center gap-2 rounded-full border border-[#BF56FF] bg-[#BF56FF] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-black hover:bg-[#d284ff]"
              >
                Далее
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="w-24" />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
