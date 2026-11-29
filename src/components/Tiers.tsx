import type { Award, AwardTier } from '@/lib/site/schema';
import { AWARD_GROUPS } from '@/lib/site/schema';
import { useT } from '@/lib/i18n';

// Award tiers are colour only, like the rarity of a keypage: a soft wash from
// the top-left corner in gold, diamond (icy blue) or silver, and a thin metal
// edge for gold and diamond. No icons, no legend. Colours: --gold-*,
// --diamond-*, --silver-* in globals.css (both themes).

export const isCardTier = (tier: string): tier is 'gold' | 'diamond' => tier === 'gold' || tier === 'diamond';
const tierClass = (tier: string) => (tier ? `tier-${tier as AwardTier}` : 'tier-none');

/** A highlight tile (Home): result, event, date and the brief. */
export function AwardTile({ award }: { award: Award }) {
  return (
    <article className={`award-card ${tierClass(award.tier)} flex h-full flex-col gap-1.5 rounded-2xl p-4`}>
      {award.year && <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.12em] tabular-nums text-faint">{award.year}</p>}
      <h3 className="m-0 text-[15.5px] font-bold leading-snug">{award.title}</h3>
      {award.detail && <p className="m-0 text-[13.5px] leading-snug text-muted">{award.detail}</p>}
      {award.note && <p className="m-0 line-clamp-3 text-[13px] leading-relaxed text-faint">{award.note}</p>}
    </article>
  );
}

/** One award on the CV: the same order as every CV item (title, event, brief), on its tier's wash. */
export function AwardItem({ award }: { award: Award }) {
  return (
    <li className={`award-card ${tierClass(award.tier)} flex flex-col rounded-xl px-3.5 py-2.5`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="m-0 text-[14px] font-semibold leading-snug text-ink">{award.title}</p>
        {award.year && <span className="whitespace-nowrap text-[12px] font-semibold tabular-nums text-faint">{award.year}</span>}
      </div>
      {award.detail && <p className="m-0 mt-0.5 text-[13px] leading-snug text-muted">{award.detail}</p>}
      {award.note && <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-faint">{award.note}</p>}
    </li>
  );
}

const groupOf = (a: Award) => a.group || AWARD_GROUPS[0];

/** Awards by group, in the admin's order (the tier shows as colour, it does not reorder). */
export function AwardsByGroup({ awards }: { awards: Award[] }) {
  const t = useT();
  const groups = AWARD_GROUPS.map((g) => ({ name: g, items: awards.filter((a) => groupOf(a) === g) })).filter((g) => g.items.length > 0);
  return (
    <div className="flex flex-col gap-5 pt-1">
      {groups.map((group) => (
        <div key={group.name}>
          {groups.length > 1 && <h3 className="mb-2 mt-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-faint">{t.value(group.name)}</h3>}
          <ul className="grid gap-2 md:grid-cols-2">
            {group.items.map((a, i) => (
              <AwardItem key={`${a.title}|${a.detail}|${a.year}|${i}`} award={a} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
