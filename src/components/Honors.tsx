import { ChevronDown } from 'lucide-react';
import type { Award } from '@/lib/site/schema';
import { AWARD_GROUPS } from '@/lib/site/schema';
import { useT } from '@/lib/i18n';

// Honors on the CV, plain like Education: no boxes, no colours. The selected
// awards come first, each with its brief; every award is then listed by group,
// one line each, behind a toggle.

const groupOf = (a: Award) => a.group || AWARD_GROUPS[0];
const keyOf = (a: Award, i: number) => `${a.title}|${a.detail}|${a.year}|${i}`;

function Selected({ award }: { award: Award }) {
  return (
    <li className="break-inside-avoid border-b border-dashed border-line py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="m-0 text-[14.5px] font-semibold leading-snug text-ink">{award.title}</p>
        {award.year && <span className="whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-accent-ink">{award.year}</span>}
      </div>
      {award.detail && <p className="m-0 mt-0.5 text-[13px] leading-snug text-muted">{award.detail}</p>}
      {award.note && <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-faint">{award.note}</p>}
    </li>
  );
}

function OneLine({ award }: { award: Award }) {
  return (
    <li className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-dashed border-line py-1.5">
      <p className="m-0 min-w-0 text-[13.5px] leading-snug">
        <span className="font-semibold text-ink">{award.title}</span>
        {award.detail && <span className="text-muted">, {award.detail}</span>}
      </p>
      {award.year && <span className="whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-faint">{award.year}</span>}
    </li>
  );
}

function ByGroup({ awards }: { awards: Award[] }) {
  const t = useT();
  const groups = AWARD_GROUPS.map((g) => ({ name: g, items: awards.filter((a) => groupOf(a) === g) })).filter((g) => g.items.length > 0);
  return (
    <div className="gap-x-12 lg:columns-2">
      {groups.map((group) => (
        <div key={group.name} className="pb-4">
          {groups.length > 1 && (
            <h3 className="m-0 break-after-avoid pb-1 pt-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-faint">{t.value(group.name)}</h3>
          )}
          <ul>
            {group.items.map((a, i) => (
              <OneLine key={keyOf(a, i)} award={a} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function HonorsList({ awards }: { awards: Award[] }) {
  const t = useT();
  const selected = awards.filter((a) => a.selected);
  // Nothing selected (e.g. a section saved before v3): show the full list open.
  if (selected.length === 0) return <ByGroup awards={awards} />;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="m-0 pt-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-faint">{t('cv.selectedHonors')}</h3>
      <ul className="gap-x-12 lg:columns-2">
        {selected.map((a, i) => (
          <Selected key={keyOf(a, i)} award={a} />
        ))}
      </ul>
      <details className="group">
        <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-[13.5px] font-semibold text-accent-ink hover:underline [&::-webkit-details-marker]:hidden">
          {t('cv.allHonors', { n: awards.length })}
          <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="pt-2">
          <ByGroup awards={awards} />
        </div>
      </details>
    </div>
  );
}

// PROTOTYPE ONLY (option A for the review, removed before commit): every award
// in the Education format, with its brief, by group.
export function AwardsPlain({ awards }: { awards: Award[] }) {
  const t = useT();
  const groups = AWARD_GROUPS.map((g) => ({ name: g, items: awards.filter((a) => groupOf(a) === g) })).filter((g) => g.items.length > 0);
  return (
    <div className="gap-x-12 lg:columns-2">
      {groups.map((group) => (
        <div key={group.name} className="pb-4">
          <h3 className="m-0 break-after-avoid pb-1 pt-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-faint">{t.value(group.name)}</h3>
          <ul>
            {group.items.map((a, i) => (
              <Selected key={keyOf(a, i)} award={a} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
