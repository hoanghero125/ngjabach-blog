import Link from 'next/link';
import { ReactNode } from 'react';
import type { Publication } from '@/lib/site/schema';
import { useSite } from '@/context/SiteContext';
import { findCategory } from '@/lib/categories';
import { dateLocale, useT } from '@/lib/i18n';
import type { Locale } from '@/lib/site/localize';

/** Page container: sidebar + content on wide screens, stacked on phones. */
export function SidebarLayout({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  return (
    <div className="relative mx-auto grid w-full max-w-[1280px] gap-10 px-6 pb-16 pt-10 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-14">
      {sidebar}
      <div className="flex min-w-0 flex-col gap-10">{children}</div>
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="soft m-0 font-display text-[34px] font-semibold leading-tight md:text-[38px]">{children}</h1>;
}

/** A paper still under review, in preparation or submitted (listed apart from the published ones). */
export const isPending = (status: string) => /review|prep|submitted/i.test(status);

/** The name on the papers when it differs from the site name ("Nguyễn Gia Bách" publishes as
 *  "Gia-Bach Nguyen"), so a reader who searched for the paper's name knows they are in the right place. */
export function PublishedAs({ className = '' }: { className?: string }) {
  const { profile } = useSite();
  const t = useT();
  const own = profile.authorName.trim();
  if (!own || own.normalize('NFC') === profile.name.trim().normalize('NFC')) return null;
  const [before, after] = t('profile.publishedAs').split('{name}');
  return (
    <p className={`m-0 text-[14px] text-muted ${className}`}>
      {before}
      <span className="font-semibold text-ink">{own}</span>
      {after}
    </p>
  );
}

/** Section title over a gilt rule: a hairline that fades from gold, starting at the gold diamond of the side strips. */
export function SectionHeading({ id, children, action, dense = false }: { id: string; children: ReactNode; action?: ReactNode; dense?: boolean }) {
  return (
    <div className={`relative flex items-baseline justify-between gap-3 ${dense ? 'mb-1.5 pb-2' : 'mb-2 pb-2.5'}`}>
      <h2 id={id} className={`soft m-0 font-display font-semibold ${dense ? 'text-[21px]' : 'text-[22px]'}`}>
        {children}
      </h2>
      {action}
      <span aria-hidden="true" className="gilt-rule" />
    </div>
  );
}

/** A plain document page (Research, News): the title at the content's left edge, the same on every such page. */
export function DocLayout({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[1280px] px-6 pb-16 pt-10">
      <header className="flex max-w-[960px] flex-col gap-3">
        <PageTitle>{title}</PageTitle>
        {intro}
      </header>
      <div className="flex max-w-[960px] flex-col gap-10 pt-8">{children}</div>
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-semibold text-accent-ink hover:underline">
      {children}
    </Link>
  );
}

export function CategoryTag({ slug, short = true }: { slug?: string | null; short?: boolean }) {
  const t = useT();
  const category = findCategory(slug);
  if (!category) return null;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${category.dot}`} />
      {t.value(short ? category.short : category.label)}
    </span>
  );
}

export interface PostSummary {
  _id: string;
  slug: string;
  title: string;
  createdAt: string;
  category?: string;
  summary: string;
  minutes: number;
}

export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }, locale: Locale = 'en') =>
  new Date(iso).toLocaleDateString(dateLocale(locale), opts);

/** One compact post row (title, one-line summary, category, date or length). */
export function PostRow({ post, showDate = 'right' }: { post: PostSummary; showDate?: 'left' | 'right' }) {
  const t = useT();
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        href={`/post/${post.slug}`}
        className={`group grid items-baseline gap-x-4 gap-y-1 py-3.5 text-ink ${
          showDate === 'left' ? 'grid-cols-[72px_minmax(0,1fr)] sm:grid-cols-[84px_minmax(0,1fr)_auto]' : 'grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_auto]'
        }`}
      >
        {showDate === 'left' && (
          <span className="text-sm tabular-nums text-faint">{formatDate(post.createdAt, { month: 'short', day: 'numeric' }, t.locale)}</span>
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[17px] font-bold group-hover:text-accent-ink">{post.title}</span>
          {post.summary && <span className="text-sm text-muted">{post.summary}</span>}
        </span>
        <span className={`flex items-center gap-2 text-[13px] text-faint ${showDate === 'left' ? 'col-start-2 sm:col-start-auto' : ''}`}>
          <CategoryTag slug={post.category} />
          {post.category && <span aria-hidden="true">·</span>}
          {showDate === 'right' ? formatDate(post.createdAt, undefined, t.locale) : t('post.minRead', { n: post.minutes })}
        </span>
      </Link>
    </li>
  );
}

// ---- Publications: one format everywhere ----
// Title; authors (the owner in bold, co-first authors marked *); venue and
// year, with a "* Co-first authors" footnote when marked; then the brief.

const CO_FIRST = /\*\s*$/;
const bareName = (author: string) => author.replace(/[\s*†‡§¶]+$/u, '');

/** True if an author entry is the site owner (ignores marks such as * or †). */
export const isOwnName = (author: string, ownName: string) => !!ownName && bareName(author) === ownName;

/** An author list with the owner's name in bold and co-first marks as superscript. */
export function Authors({ authors, end = '' }: { authors: string[]; end?: string }) {
  const { profile } = useSite();
  return (
    <>
      {authors.map((author, i) => {
        const name = bareName(author);
        const mark = CO_FIRST.test(author) ? <sup className="ml-px text-[0.8em]">*</sup> : null;
        return (
          <span key={`${author}-${i}`}>
            {isOwnName(author, profile.authorName) ? (
              <strong className="font-bold text-ink">
                {name}
                {mark}
              </strong>
            ) : (
              <>
                {name}
                {mark}
              </>
            )}
            {i < authors.length - 1 ? ', ' : end}
          </span>
        );
      })}
    </>
  );
}

const linkPill =
  'inline-flex min-h-8 items-center rounded-full border border-line px-3 text-[13px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent-ink';

function PublicationLinks({ pub, dense }: { pub: Publication; dense: boolean }) {
  if (pub.links.length === 0) return null;
  const cls = dense ? 'font-semibold text-accent-ink hover:underline' : linkPill;
  return (
    <div className={`flex flex-wrap ${dense ? 'gap-3 pt-0.5 text-[12.5px]' : 'gap-1.5 pt-1'}`}>
      {pub.links.map((link) =>
        link.href.startsWith('/') ? (
          <Link key={link.href} href={link.href} className={cls}>
            {link.label}
          </Link>
        ) : (
          <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
            {link.label}
          </a>
        )
      )}
    </div>
  );
}

/** A publication: `card` on Home and Research, `dense` on the CV. */
/** `showStatus={false}` where a heading already says the status (Research, "Under review"). */
export function PublicationItem({ pub, dense = false, showStatus = true }: { pub: Publication; dense?: boolean; showStatus?: boolean }) {
  const t = useT();
  const coFirst = pub.authors.some((a) => CO_FIRST.test(a));
  const Wrapper = dense ? 'div' : 'article';
  return (
    <Wrapper className={dense ? 'flex flex-col gap-1' : 'flex flex-col gap-1.5 rounded-[20px] border border-line bg-surface p-4'}>
      <div className="flex items-start justify-between gap-x-3 gap-y-1.5 max-sm:flex-col-reverse">
        <h3 className={`m-0 min-w-0 flex-1 font-bold leading-snug ${dense ? 'text-[14.5px] font-semibold' : 'text-[17px]'}`}>{pub.title}</h3>
        {showStatus && pub.status && <StatusPill status={pub.status} />}
      </div>
      {pub.authors.length > 0 && (
        <p className={`m-0 leading-relaxed text-muted ${dense ? 'text-[13px]' : 'text-sm'}`}>
          <Authors authors={pub.authors} />
        </p>
      )}
      {(pub.venue || coFirst) && (
        <p className={`m-0 flex flex-wrap items-baseline gap-x-3 ${dense ? 'text-[12.5px]' : 'text-[13.5px]'}`}>
          {pub.venue && (
            <em className="text-muted">
              {pub.venue}, {pub.year}
            </em>
          )}
          {coFirst && <span className="text-faint">* {t('pub.coFirst')}</span>}
        </p>
      )}
      {pub.summary && <p className={`m-0 leading-relaxed text-faint ${dense ? 'text-[13px]' : 'text-[13.5px]'}`}>{pub.summary}</p>}
      <PublicationLinks pub={pub} dense={dense} />
    </Wrapper>
  );
}

/** A small status label in capitals, gold and neutrals only: Accepted and Published in gold, the rest grey. */
export function StatusPill({ status }: { status: string }) {
  const t = useT();
  const done = /accepted|published|shipped/i.test(status);
  return (
    <span
      className={`inline-flex max-w-full shrink-0 items-center text-[10.5px] font-bold uppercase leading-snug tracking-[0.1em] ${done ? 'text-accent-ink' : 'text-faint'} ${
        status.length <= 24 ? 'whitespace-nowrap' : ''
      }`}
    >
      {t.value(status)}
    </span>
  );
}

/**
 * One CV entry, the same shape everywhere: title and date on the first line,
 * the organisation (and place) under it, then the brief.
 */
/** Keep a year range such as 2021–2022 on one line. */
export const keepRanges = (s: string) => s.replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2');

/**
 * One CV item: title and date, organisation, brief.
 * `flow`: the list flows into columns, so every item keeps the same top padding and rule.
 * `compact`: the organisation follows the title on the same line (for the shorter sections).
 */
export function Entry({ title, date, org, brief, flow = false, compact = false }: { title: string; date?: string; org?: string; brief?: string; flow?: boolean; compact?: boolean }) {
  return (
    <li className={`break-inside-avoid border-b border-dashed border-line ${compact ? 'py-2' : 'py-2.5'} ${flow ? '' : 'first:pt-1 last:border-b-0'}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="m-0 min-w-0 text-[14.5px] leading-snug">
          <span className="font-semibold text-ink">{keepRanges(title)}</span>
          {compact && org && <span className="text-[13.5px] text-muted">, {org}</span>}
        </p>
        {date && <span className="whitespace-nowrap text-[12.5px] tabular-nums text-muted">{date}</span>}
      </div>
      {!compact && org && <p className="m-0 mt-0.5 text-[13px] leading-snug text-muted">{org}</p>}
      {brief && <p className="m-0 mt-1 text-[13px] leading-relaxed text-faint">{keepRanges(brief)}</p>}
    </li>
  );
}
