import React, { useMemo, useState } from 'react';
import MediaSlot from '../components/MediaSlot';
import BriefSection from '../components/BriefSection';
import { WORKS_COLLECTION } from '../data/omegaHybridData';

const CATEGORIES = [
  'Все',
  'Форумы и ивенты',
  'Выставки',
  'AI & Консультанты',
  'Игры и геймификация',
  '3D & Motion',
  'BTL и сенсорика',
  'Indoor-сеть',
];

export default function WorksPage({ onNavigate, onPlayReel, onSelectCase }) {
  const [filter, setFilter] = useState('Все');

  const items = useMemo(
    () =>
      filter === 'Все'
        ? WORKS_COLLECTION
        : WORKS_COLLECTION.filter((w) => w.category === filter),
    [filter]
  );

  return (
    <div className="relative z-10 w-full pt-28 pb-12">
      <section className="mx-auto max-w-[90rem] px-5 md:px-10 py-10">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#BF56FF]">
          PORTFOLIO & REELS · 01 — {String(WORKS_COLLECTION.length).padStart(2, '0')}
        </div>
        <h1 className="mt-3 font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase leading-[0.96] text-white">
          Наши <span className="clipped-violet-blue">проекты</span>
        </h1>

        {/* Filter Chips */}
        <div className="mt-8 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`btn-press rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] transition-colors ${
                filter === cat
                  ? 'border border-[#BF56FF] bg-[#BF56FF] text-black font-semibold'
                  : 'border border-white/15 bg-white/[0.04] text-[#F9F9F9]/80 hover:border-white/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid of Reels / Cases */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <article
              key={item.id}
              onClick={() => onSelectCase(item)}
              className="glass-panel group rounded-2xl p-3.5 transition-all duration-300 hover:-translate-y-1 hover:border-[#BF56FF]/60"
            >
              <MediaSlot
                image={item.image}
                alt={item.client}
                badge={`${item.index} · ${item.category}`}
                duration={item.reelDuration}
                aspectClass="aspect-[9/14]"
                onPlay={() =>
                  onPlayReel({
                    title: `${item.client} — ${item.format}`,
                    subtitle: item.short,
                    image: item.image,
                    video: item.video,
                    duration: item.reelDuration,
                  })
                }
              />

              <div className="mt-3.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-base font-bold uppercase text-white">
                    {item.client}
                  </h2>
                  <span className="shrink-0 rounded-full border border-[#BF56FF]/40 bg-[#BF56FF]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#BF56FF] tabular-nums">
                    {item.metric}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#828282]">{item.format}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <BriefSection onOpenWizard={() => onNavigate('brief')} />
    </div>
  );
}
