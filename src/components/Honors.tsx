import type { ReactNode } from 'react';
import type { Award } from '@/lib/site/schema';
import { AWARD_GROUPS, stageMark } from '@/lib/site/schema';
import { useT } from '@/lib/i18n';
import { keepRanges } from '@/components/Blocks';

// Honors on the CV, plain like Education: no boxes, no colours, no toggles; every award shows.
// 1. Selected awards first, each with its brief, in a two-column grid read row by row.
// 2. Every other award in its group, one line each. On wide screens the groups flow down two
//    balanced columns; each group stays in one column.
// A small diamond hangs in the margin before a title: filled for an award won at national or
// international level, outlined for regional or city level (the award's "stage"). It never moves
// the text, so the list stays as dense as without it. One legend line explains it.

const groupOf = (a: Award) => a.group || AWARD_GROUPS[0];
const keyOf = (a: Award, i: number) => `${a.title}|${a.detail}|${a.year}|${i}`;

/** The stage mark, hanging left of the title; the words are there for screen readers. */
function Mark({ award }: { award: Award }) {
  const t = useT();
  const mark = stageMark(award.stage);
  if (!mark) return null;
  return (
    <>
      <span aria-hidden="true" className={`stage-mark ${mark}`} />
      <span className="sr-only">{t(mark === 'full' ? 'cv.stageNational' : 'cv.stageRegional')}: </span>
    </>
  );
}

/** "**13th of 74**" in a brief becomes bold: the figure that makes the award count. */
export function withBold(text: string): ReactNode[] {
  return keepRanges(text)
    .split(/\*\*(.+?)\*\*/g)
    .map((part, i) => (i % 2 ? <strong key={i} className="font-bold text-muted">{part}</strong> : part));
}

function Selected({ award }: { award: Award }) {
  return (
    <li className="break-inside-avoid border-b border-dashed border-line py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="relative m-0 text-[14.5px] font-semibold leading-snug text-ink">
          <Mark award={award} />
          {keepRanges(award.title)}
        </p>
        {award.year && <span className="whitespace-nowrap text-[12.5px] tabular-nums text-muted">{award.year}</span>}
      </div>
      {award.detail && <p className="m-0 mt-0.5 text-[13px] leading-snug text-muted">{award.detail}</p>}
      {award.note && <p className="m-0 mt-1 text-[13px] leading-relaxed text-faint">{withBold(award.note)}</p>}
    </li>
  );
}

function OneLine({ award }: { award: Award }) {
  return (
    <li className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-dashed border-line py-1.5">
      <p className="relative m-0 min-w-0 text-[13.5px] leading-snug">
        <Mark award={award} />
        <span className="font-semibold text-ink">{keepRanges(award.title)}</span>
        {award.detail && <span className="text-muted">, {award.detail}</span>}
      </p>
      {award.year && <span className="whitespace-nowrap text-[12.5px] tabular-nums text-muted">{award.year}</span>}
    </li>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <h3 className="m-0 break-after-avoid pb-1 pt-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-faint">{children}</h3>
);

export function HonorsList({ awards }: { awards: Award[] }) {
  const t = useT();
  const selected = awards.filter((a) => a.show === 'selected');
  const rest = awards.filter((a) => a.show !== 'selected');
  const groups = AWARD_GROUPS.map((g) => ({ name: g, items: rest.filter((a) => groupOf(a) === g) })).filter((g) => g.items.length > 0);
  const marks = new Set(awards.map((a) => stageMark(a.stage)));

  return (
    <div className="flex flex-col gap-3">
      {(marks.has('full') || marks.has('hollow')) && (
        <p aria-hidden="true" className="m-0 flex flex-wrap gap-x-5 text-[12px] text-faint">
          {marks.has('full') && (
            <span>
              <span className="stage-mark full static-mark" /> {t('cv.stageNational')}
            </span>
          )}
          {marks.has('hollow') && (
            <span>
              <span className="stage-mark hollow static-mark" /> {t('cv.stageRegional')}
            </span>
          )}
        </p>
      )}
      {selected.length > 0 && (
        <div>
          <Label>{t('cv.selectedHonors')}</Label>
          <ul className="grid gap-x-12 lg:grid-cols-2">
            {selected.map((a, i) => (
              <Selected key={keyOf(a, i)} award={a} />
            ))}
          </ul>
        </div>
      )}
      {groups.length > 0 && (
        <div id="honors-all" className="gap-x-12 pt-1 lg:columns-2">
          {groups.map((group) => (
            <div key={group.name} className="break-inside-avoid pb-3">
              <Label>{t.value(group.name)}</Label>
              <ul>
                {group.items.map((a, i) => (
                  <OneLine key={keyOf(a, i)} award={a} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
