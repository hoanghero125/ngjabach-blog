import type { ReactElement } from 'react';
import type { Award, AwardTier } from '@/lib/site/schema';
import { AWARD_GROUPS } from '@/lib/site/schema';

// Award tiers: gold, diamond and silver, drawn as metal (a gradient), never as
// the flat gold accent. Colours live in globals.css (--gold-*, --diamond-*,
// --silver-*) so both themes change together.

const SHAPES: Record<AwardTier, ReactElement> = {
  gold: <path className="g" d="M3 18h18L19 7l-4.5 4L12 4l-2.5 7L5 7z" />,
  diamond: (
    <>
      <path className="g" d="M6 3h12l4 6-10 12L2 9z" />
      <path className="f" d="M2 9h20" />
      <path className="f" d="M9.5 3L8 9l4 12 4-12-1.5-6" />
    </>
  ),
  silver: (
    <>
      <path className="g" d="M12 2l8.5 5v10L12 22l-8.5-5V7z" />
      <path className="f" d="M12 7l4.3 2.5v5L12 17l-4.3-2.5v-5z" />
    </>
  ),
};

const TIER_NAME: Record<AwardTier, string> = { gold: 'Gold tier', diamond: 'Diamond tier', silver: 'Silver tier' };

/** The gradients the gems are filled with. Rendered once per page (in _app). */
export function GemDefs() {
  const stops = (t: AwardTier) =>
    [0, 0.45, 0.7, 1].map((offset, i) => <stop key={offset} offset={offset} style={{ stopColor: `var(--${t}-g${i + 1})` }} />);
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="absolute h-0 w-0 overflow-hidden">
      <defs>
        {(['gold', 'diamond', 'silver'] as const).map((t) => (
          <linearGradient key={t} id={`gem-${t}`} x1="0" y1="0" x2="1" y2="1">
            {stops(t)}
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

export function Gem({ tier, className = 'h-5 w-5' }: { tier: AwardTier; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`gem tier-${tier} shrink-0 ${className}`} role="img" aria-label={TIER_NAME[tier]}>
      {SHAPES[tier]}
    </svg>
  );
}

export const isCardTier = (tier: string): tier is 'gold' | 'diamond' => tier === 'gold' || tier === 'diamond';

/** A gold or diamond award: surface card, metal ring, gem tile. `tile` stacks it for a row of highlights. */
export function AwardCard({ award, compact = false, tile = false }: { award: Award; compact?: boolean; tile?: boolean }) {
  const tier = award.tier as AwardTier;
  if (tile) {
    return (
      <article className={`foil-card tier-${tier} flex h-full flex-col gap-2 rounded-2xl p-4`}>
        <div className="flex items-center justify-between gap-3">
          <span className="gem-tile flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px]">
            <Gem tier={tier} className="h-[18px] w-[18px]" />
          </span>
          {award.year && <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-faint">{award.year}</span>}
        </div>
        <h3 className="m-0 text-[15.5px] font-bold leading-snug">{award.title}</h3>
        {award.detail && <p className="m-0 mt-auto text-[13.5px] leading-snug text-muted">{award.detail}</p>}
      </article>
    );
  }
  return (
    <article className={`foil-card tier-${tier} flex items-start gap-3.5 rounded-2xl ${compact ? 'p-3.5' : 'px-[18px] py-3.5'}`}>
      <span className="gem-tile flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px]">
        <Gem tier={tier} className="h-[18px] w-[18px]" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 className="m-0 text-base font-bold leading-snug">{award.title}</h3>
          {award.year && <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-faint">{award.year}</span>}
        </div>
        {award.detail && <p className="m-0 text-sm text-muted">{award.detail}</p>}
        {!compact && award.note && <p className="m-0 text-[13.5px] leading-relaxed text-faint">{award.note}</p>}
      </div>
    </article>
  );
}

/** Any other award: one row, a small gem for silver. */
export function AwardRow({ award }: { award: Award }) {
  return (
    <li className="grid grid-cols-[16px_minmax(0,1fr)_auto] items-baseline gap-x-2.5 border-b border-dashed border-line py-2.5 text-[15px] last:border-b-0">
      <span className="self-center">{award.tier ? <Gem tier={award.tier as AwardTier} className="h-3.5 w-3.5" /> : null}</span>
      <span className="text-muted">
        <strong className="text-ink">{award.title}</strong>
        {award.detail && <>, {award.detail}</>}
        {award.note && <span className="mt-0.5 block text-[13.5px] text-faint">{award.note}</span>}
      </span>
      <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-faint">{award.year}</span>
    </li>
  );
}

/** One line that explains the metals. */
export function TierKey() {
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-faint">
      <span className="inline-flex items-center gap-1.5">
        <Gem tier="gold" className="h-3.5 w-3.5" /> first place, national or international
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Gem tier="diamond" className="h-3.5 w-3.5" /> national stage
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Gem tier="silver" className="h-3.5 w-3.5" /> university, city or regional
      </span>
    </p>
  );
}

const groupOf = (a: Award) => a.group || AWARD_GROUPS[0];

/**
 * Awards by group. In the first group, gold and diamond become cards; every
 * other award is a compact row. Order inside each tier follows the admin.
 */
export function AwardsByGroup({ awards }: { awards: Award[] }) {
  const groups = AWARD_GROUPS.map((g) => ({ name: g, items: awards.filter((a) => groupOf(a) === g) })).filter((g) => g.items.length > 0);
  return (
    <div className="flex flex-col gap-3 pt-1">
      {awards.some((a) => a.tier) && <TierKey />}
      {groups.map((group, gi) => {
        const cards = gi === 0 && group.name === AWARD_GROUPS[0] ? group.items.filter((a) => isCardTier(a.tier)) : [];
        const rest = group.items.filter((a) => !cards.includes(a));
        const ranked = [...rest].sort((a, b) => rank(a.tier) - rank(b.tier));
        return (
          <div key={group.name}>
            {groups.length > 1 && (
              <h3 className="mb-2 mt-3 text-[12px] font-bold uppercase tracking-[0.14em] text-faint">{group.name}</h3>
            )}
            {cards.length > 0 && (
              <div className="mb-1 flex flex-col gap-2.5">
                {cards.map((a, i) => (
                  <AwardCard key={`${a.title}|${a.detail}|${i}`} award={a} />
                ))}
              </div>
            )}
            {ranked.length > 0 && (
              <ul>
                {ranked.map((a, i) => (
                  <AwardRow key={`${a.title}|${a.detail}|${i}`} award={a} />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

const RANK: Record<string, number> = { gold: 0, diamond: 1, silver: 2 };
const rank = (tier: string) => RANK[tier] ?? 3;
