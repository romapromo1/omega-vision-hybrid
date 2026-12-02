import React from 'react';
import MediaSlot from '../components/MediaSlot';
import BriefSection from '../components/BriefSection';

const STUDIO_TRACKS = [
  {
    num: '01',
    title: '3D-Конфигураторы 1:1',
    timing: 'от 5 дней · от 80 000 ₽',
    desc: 'Интерактивные 3D-витрины автомобилей (BMW M4 Competition), спортивной экипировки (Adidas Padel) и объектов девелопмента с вращением по тач-стеклу 86″.',
    image: './media/visionbox-auto-configurator.jpg',
    duration: '0:48',
  },
  {
    num: '02',
    title: '3D-Контент & Motion Design',
    timing: 'от 1 дня · от 40 000 ₽',
    desc: 'Вертикальные 2160×3840 ролики с парящими объектами и тенями на внутренних стенках световой камеры. Заметны с 25 метров в любом павильоне.',
    image: './media/visionbox-daylight-sculpture.jpg',
    video: './media/studio-3d-motion-reel.mp4',
    duration: '0:25',
  },
  {
    num: '03',
    title: 'Нейроконсультант (UE5 + LLM)',
    timing: 'от 10 дней · от 150 000 ₽',
    desc: 'Голосовой 3D-нейроконсультант, обученный на ваших данных: отвечает голосом 24/7 и доводит до QR-сделки.',
    image: './media/event-ai-ambassador.jpg',
    duration: '0:56',
  },
  {
    num: '04',
    title: 'Голографический спикер 2,2 м',
    timing: 'под событие · live WebRTC',
    desc: 'Прямая телепортация топ-менеджера или амбассадора на сцену форума в масштабе 1:1 с минимальной задержкой и синхронным звуком зала.',
    image: './media/event-holo-teleport.jpg',
    duration: '0:47',
  },
];

const MARQUEE_TAGS = [
  '3D Анимация 4K 9:16',
  'Unreal Engine 5',
  'Конфигураторы 1:1',
  'Нейроаватары LLM',
  'Голографический эфир',
  'Motion-дизайн',
  'VFX & Физика',
  'Three.js / WebGL',
];

export default function StudioPage({ onNavigate, onPlayReel }) {
  return (
    <div className="relative z-10 w-full pt-28 pb-12">
      {/* Hero */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-10 md:py-16">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
          O STUDIO · 3D, MOTION И РАЗРАБОТКА
        </div>
        <h1 className="mt-3 font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase leading-[0.96] text-white wrap-balance">
          Контент, который <span className="clipped-violet-blue">парит в объёме</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F9F9F9]/80">
          Собственная 3D/AI-студия внутри Omega Vision: снимаем, рендерим и программируем сценарии специально под оптику и глубину световой камеры 86″ 4K.
        </p>
      </section>

      {/* Capability Marquee Strip (exact /studio signature) */}
      <div className="overflow-hidden border-y border-white/10 bg-white/[0.03] py-4">
        <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap px-5">
          {[...MARQUEE_TAGS, ...MARQUEE_TAGS].map((tag, i) => (
            <span
              key={i}
              className="font-display text-sm sm:text-base font-semibold uppercase tracking-[0.14em] text-white/80"
            >
              {tag} <span className="ml-8 text-[#BF56FF]">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Studio Vertical Showcase Bands with Play-Icon Video Placeholders */}
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-14 space-y-12">
        {STUDIO_TRACKS.map((track, idx) => (
          <div
            key={track.num}
            className="glass-panel grid grid-cols-1 lg:grid-cols-2 gap-8 items-center rounded-[1.5rem] p-5 sm:p-8"
          >
            <div className={idx % 2 === 1 ? 'lg:order-2' : ''}>
              <MediaSlot
                image={track.image}
                alt={track.title}
                badge={`STUDIO ${track.num} · REEL`}
                duration={track.duration}
                aspectClass="aspect-[16/10]"
                onPlay={() =>
                  onPlayReel({
                    title: track.title,
                    subtitle: track.desc,
                    image: track.image,
                    video: track.video,
                    duration: track.duration,
                  })
                }
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 font-mono text-xs uppercase tracking-[0.16em] text-[#BF56FF]">
                <span>НАПРАВЛЕНИЕ {track.num}</span>
                <span className="text-[#828282]">{track.timing}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase text-white wrap-balance">
                {track.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#F9F9F9]/80">
                {track.desc}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('brief')}
                className="btn-press mt-2 inline-flex rounded-full border border-white/25 bg-white/5 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#FFFF00] hover:text-[#FFFF00]"
              >
                Заказать продакшн →
              </button>
            </div>
          </div>
        ))}
      </section>

      <BriefSection onOpenWizard={() => onNavigate('brief')} />
    </div>
  );
}
