import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Award } from '@/lib/site/schema';
import { AWARD_GROUPS } from '@/lib/site/schema';
import { useT } from '@/lib/i18n';
import { keepRanges } from '@/components/Blocks';

// Honors on the CV, plain like Education: no boxes, no colours, nothing dropped.
// 1. Selected awards first, each with its brief (two columns on wide screens).
// 2. The others by group, one line each.
// 3. Those marked "more" (the least important) stay in their group, hidden until "Show more".

const groupOf = (a: Award) => a.group || AWARD_GROUPS[0];
// On wide screens the groups flow down two balanced columns (a long group may continue at the top of
// the second column; a heading always stays with its first line), so neither column leaves a hole.
const keyOf = (a: Award, i: number) => `${a.title}|${a.detail}|${a.year}|${i}`;

function Selected({ award }: { award: Award }) {
  return (
    <li className="break-inside-avoid border-b border-dashed border-line py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="m-0 text-[14.5px] font-semibold leading-snug text-ink">{keepRanges(award.title)}</p>
        {award.year && <span className="whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-muted">{award.year}</span>}
      </div>
      {award.detail && <p className="m-0 mt-0.5 text-[13px] leading-snug text-muted">{award.detail}</p>}
      {award.note && <p className="m-0 mt-1 text-[13px] leading-relaxed text-faint">{award.note}</p>}
    </li>
  );
}

function OneLine({ award, hidden }: { award: Award; hidden: boolean }) {
  return (
    <li hidden={hidden} className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-dashed border-line py-1.5">
      <p className="m-0 min-w-0 text-[13.5px] leading-snug">
        <span className="font-semibold text-ink">{keepRanges(award.title)}</span>
        {award.detail && <span className="text-muted">, {award.detail}</span>}
      </p>
      {award.year && <span className="whitespace-nowrap text-[12.5px] tabular-nums text-faint">{award.year}</span>}
    </li>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <h3 className="m-0 break-after-avoid pb-1 pt-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-faint">{children}</h3>
);

export function HonorsList({ awards }: { awards: Award[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const selected = awards.filter((a) => a.show === 'selected');
  const rest = awards.filter((a) => a.show !== 'selected');
  const more = rest.filter((a) => a.show === 'more').length;
  const groups = AWARD_GROUPS.map((g) => ({ name: g, items: rest.filter((a) => groupOf(a) === g) })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-3">
      {selected.length > 0 && (
        <div>
          <Label>{t('cv.selectedHonors')}</Label>
          {/* A grid, so the selected awards read row by row in the admin's order. */}
          <ul className="grid gap-x-12 lg:grid-cols-2">
            {selected.map((a, i) => (
              <Selected key={keyOf(a, i)} award={a} />
            ))}
          </ul>
        </div>
      )}
      {groups.length > 0 && (
        <div id="honors-all" className="gap-x-12 pt-1 lg:columns-2">
          {groups.map((group) => {
            const shown = group.items.filter((a) => open || a.show !== 'more').length;
            return (
              <div key={group.name} hidden={shown === 0} className="pb-3">
                <Label>{t.value(group.name)}</Label>
                <ul>
                  {group.items.map((a, i) => (
                    <OneLine key={keyOf(a, i)} award={a} hidden={!open && a.show === 'more'} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
      {more > 0 && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="honors-all"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-10 items-center gap-1.5 self-start text-[13.5px] font-semibold text-accent-ink hover:underline"
        >
          {open ? t('cv.showFewer') : t('cv.showMore', { n: more })}
          <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  );
}
