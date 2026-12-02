import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { CONTACT } from '../data/omegaHybridData';
import { LEGAL_ENTITY } from '../data/legalConfig';
import ConsentCheckboxes from './ConsentCheckboxes';

export default function BriefSection({ onOpenWizard }) {
  const [form, setForm] = useState({ name: '', contact: '', format: '', message: '' });
  const [consentPdn, setConsentPdn] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.contact.trim()) return;
    if (!consentPdn) {
      setConsentError(true);
      return;
    }
    setConsentError(false);
    // Consent audit metadata ready for Russian backend logging (152-FZ)
    const _consentMeta = {
      consentPdn: true,
      consentPdnVersion: LEGAL_ENTITY.consentPdnVersion,
      consentMarketing,
      consentMarketingVersion: consentMarketing ? LEGAL_ENTITY.consentMarketingVersion : null,
      acceptedAt: new Date().toISOString(),
    };
    void _consentMeta;
    setSubmitted(true);
  };

  return (
    <section id="send-mail" className="relative z-10 w-full py-20 md:py-32">
      <div className="mx-auto max-w-[90rem] px-5 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-0 items-start">
          {/* Left Column: Giant Display Header + Direct Contacts */}
          <div className="lg:pr-16 flex flex-col justify-between gap-10">
            <div>
              <h2 className="font-display text-5xl sm:text-7xl xl:text-[5.8rem] font-black uppercase leading-[0.94] tracking-tight text-white">
                Свяжитесь
                <br />
                с нами
              </h2>

              <p className="mt-6 max-w-md text-sm sm:text-base leading-relaxed text-[#828282]">
                Приезжайте на живую демонстрацию VisionBox 86″ или получите первый концепт сценария и смету под вашу площадку уже через 1 день.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <a
                  href={CONTACT.emailHref}
                  className="glass-panel btn-press rounded-xl p-4 hover:border-[#BF56FF] transition-colors"
                >
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#828282]">
                    Почта для расчёта
                  </div>
                  <div className="mt-1.5 text-sm font-medium text-white break-all">
                    {CONTACT.email}
                  </div>
                </a>

                <a
                  href={CONTACT.phoneHref}
                  className="glass-panel btn-press rounded-xl p-4 hover:border-[#BF56FF] transition-colors"
                >
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#828282]">
                    {CONTACT.person} · {CONTACT.role}
                  </div>
                  <div className="mt-1.5 text-sm font-mono font-semibold text-white tabular-nums">
                    {CONTACT.phoneDisplay}
                  </div>
                </a>
              </div>

              {onOpenWizard && (
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="btn-press inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
                >
                  Открыть пошаговый конструктор сметы
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Hairline Minimalist Form (matching .form-wrapper) */}
          <div className="lg:border-l lg:border-white/20 lg:pl-16 pt-2">
            <h3 className="font-display text-2xl sm:text-4xl font-bold uppercase leading-tight text-white">
              Расскажите о задаче..
            </h3>

            {!submitted ? (
              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div className="border-b border-white/20 pb-2 focus-within:border-[#BF56FF] transition-colors">
                  <label htmlFor="brief-name" className="sr-only">
                    Ваше имя
                  </label>
                  <input
                    id="brief-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ваше имя и компания *"
                    className="w-full bg-transparent py-2 text-base sm:text-lg text-[#F9F9F9] placeholder-[#828282] focus:outline-none"
                  />
                </div>

                <div className="border-b border-white/20 pb-2 focus-within:border-[#BF56FF] transition-colors">
                  <label htmlFor="brief-contact" className="sr-only">
                    Email или Telegram
                  </label>
                  <input
                    id="brief-contact"
                    type="text"
                    required
                    value={form.contact}
                    onChange={(e) => setForm({ ...form, contact: e.target.value })}
                    placeholder="Email, телефон или @telegram *"
                    className="w-full bg-transparent py-2 text-base sm:text-lg text-[#F9F9F9] placeholder-[#828282] focus:outline-none"
                  />
                </div>

                <div className="border-b border-white/20 pb-2 focus-within:border-[#BF56FF] transition-colors">
                  <label htmlFor="brief-format" className="sr-only">
                    Направление
                  </label>
                  <input
                    id="brief-format"
                    type="text"
                    value={form.format}
                    onChange={(e) => setForm({ ...form, format: e.target.value })}
                    placeholder="Формат (Аренда / 3D-ролик / AI / Индор-сеть)"
                    className="w-full bg-transparent py-2 text-base sm:text-lg text-[#F9F9F9] placeholder-[#828282] focus:outline-none"
                  />
                </div>

                <div className="border-b border-white/20 pb-2 focus-within:border-[#BF56FF] transition-colors">
                  <label htmlFor="brief-msg" className="sr-only">
                    Комментарий
                  </label>
                  <textarea
                    id="brief-msg"
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Даты, площадка или идея активации"
                    className="w-full resize-none bg-transparent py-2 text-base sm:text-lg text-[#F9F9F9] placeholder-[#828282] focus:outline-none"
                  />
                </div>

                <ConsentCheckboxes
                  idPrefix="brief-section"
                  consentPdn={consentPdn}
                  onChangePdn={(val) => {
                    setConsentPdn(val);
                    if (val) setConsentError(false);
                  }}
                  consentMarketing={consentMarketing}
                  onChangeMarketing={setConsentMarketing}
                  showError={consentError}
                />

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    className="btn-press rounded-full border border-[#F9F9F9] bg-white/[0.03] px-10 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-xl transition-all hover:scale-105 hover:border-[#FFFF00] hover:text-[#FFFF00]"
                  >
                    Отправить заявку
                  </button>
                  <span className="font-mono text-[11px] text-[#828282]">
                    Ответим в течение дня
                  </span>
                </div>
              </form>
            ) : (
              <div className="glass-panel mt-8 rounded-2xl p-7">
                <CheckCircle2 className="h-9 w-9 text-[#BF56FF]" />
                <h4 className="mt-4 font-display text-xl font-bold uppercase text-white">
                  Заявка получена!
                </h4>
                <p className="mt-2 text-sm text-[#F9F9F9]/80">
                  {form.name}, спасибо! Роман Михайлов свяжется с вами по контакту{' '}
                  <span className="text-white font-medium">{form.contact}</span> и подготовит первый концепт.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setConsentPdn(false);
                    setConsentMarketing(false);
                    setConsentError(false);
                    setForm({ name: '', contact: '', format: '', message: '' });
                  }}
                  className="btn-press mt-5 rounded-full border border-white/25 px-5 py-2 text-xs uppercase tracking-[0.14em] text-white hover:border-[#BF56FF]"
                >
                  Отправить ещё
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
