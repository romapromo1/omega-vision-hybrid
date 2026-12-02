import React from 'react';
import { Check } from 'lucide-react';

export default function ConsentCheckboxes({
  consentPdn,
  onChangePdn,
  consentMarketing,
  onChangeMarketing,
  showError = false,
  compact = false,
  idPrefix = 'form',
}) {
  const openDoc = (e, route) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.hash = `#/${route}`;
  };

  const textSize = compact ? 'text-[11px] leading-snug' : 'text-xs leading-relaxed';

  return (
    <div className={compact ? 'space-y-2.5 pt-1' : 'space-y-3 pt-1'}>
      {/* Обязательное раздельное согласие на обработку ПДн (ст. 9 152-ФЗ) */}
      <label
        htmlFor={`${idPrefix}-consent-pdn`}
        className={`flex items-start gap-2.5 cursor-pointer select-none ${textSize} ${
          showError && !consentPdn ? 'text-[#ff7ab8]' : 'text-[#F9F9F9]/75'
        }`}
      >
        <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            id={`${idPrefix}-consent-pdn`}
            type="checkbox"
            checked={consentPdn}
            onChange={(e) => onChangePdn(e.target.checked)}
            className="peer sr-only"
          />
          <span
            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
              consentPdn
                ? 'border-[#BF56FF] bg-[#BF56FF] text-black'
                : showError
                  ? 'border-[#ff7ab8] bg-[#ff7ab8]/10'
                  : 'border-white/30 bg-white/[0.04] peer-hover:border-white/60'
            }`}
          >
            {consentPdn && <Check className="h-3 w-3 stroke-[3]" />}
          </span>
        </span>
        <span>
          Даю{' '}
          <a
            href="#/consent"
            onClick={(e) => openDoc(e, 'consent')}
            className="text-[#BF56FF] underline underline-offset-2 hover:text-white transition-colors"
          >
            согласие на обработку персональных данных
          </a>{' '}
          и подтверждаю ознакомление с{' '}
          <a
            href="#/privacy"
            onClick={(e) => openDoc(e, 'privacy')}
            className="text-[#BF56FF] underline underline-offset-2 hover:text-white transition-colors"
          >
            Политикой обработки ПДн (152-ФЗ)
          </a>
          <span className="text-[#BF56FF]"> *</span>
        </span>
      </label>

      {showError && !consentPdn && (
        <p className="pl-6 text-[11px] text-[#ff7ab8]">
          Для отправки заявки необходимо отметить согласие на обработку персональных данных.
        </p>
      )}

      {/* Отдельное необязательное согласие на рекламу/рассылку (38-ФЗ + ст. 15 152-ФЗ) */}
      <label
        htmlFor={`${idPrefix}-consent-marketing`}
        className={`flex items-start gap-2.5 cursor-pointer select-none ${textSize} text-[#828282] hover:text-[#F9F9F9]/75 transition-colors`}
      >
        <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            id={`${idPrefix}-consent-marketing`}
            type="checkbox"
            checked={consentMarketing}
            onChange={(e) => onChangeMarketing(e.target.checked)}
            className="peer sr-only"
          />
          <span
            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
              consentMarketing
                ? 'border-[#BF56FF] bg-[#BF56FF] text-black'
                : 'border-white/20 bg-white/[0.03] peer-hover:border-white/45'
            }`}
          >
            {consentMarketing && <Check className="h-3 w-3 stroke-[3]" />}
          </span>
        </span>
        <span>
          Согласен(на) получать информационные и коммерческие предложения Omega Vision (
          <a
            href="#/consent"
            onClick={(e) => openDoc(e, 'consent')}
            className="underline underline-offset-2 hover:text-white transition-colors"
          >
            условия 38-ФЗ
          </a>
          , необязательно).
        </span>
      </label>
    </div>
  );
}
