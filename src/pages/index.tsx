import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import ProfileSidebar from '@/components/ProfileSidebar';
import { isPending, PageTitle, PublicationItem, PublishedAs, SectionHeading, SidebarLayout, TextLink } from '@/components/Blocks';
import { useT } from '@/lib/i18n';
import { toLocale } from '@/lib/site/localize';
import type { GetStaticProps } from 'next';
import { useSite } from '@/context/SiteContext';
import { loadSiteForPage } from '@/lib/site/load';

const UPDATES_SHOWN = 5;
const NUMBER_WORDS = {
  en: ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'],
  vi: ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'],
};

export default function Home() {
  const t = useT();
  const { profile, news, publications } = useSite();
  const [showAll, setShowAll] = useState(false);
  const selected = publications.filter((p) => p.selected);
  // Papers under review are not on Home; one line says how many wait on the Research page.
  const underReview = publications.filter((p) => !p.selected && isPending(p.status)).length;
  const underReviewLine =
    underReview === 1
      ? t('home.moreUnderReviewOne')
      : t('home.moreUnderReview', { n: NUMBER_WORDS[t.locale][underReview] || underReview });
  const updates = showAll ? news : news.slice(0, UPDATES_SHOWN);
  const ownName = profile.authorName.trim();
  const title = ownName && ownName !== profile.name ? `${profile.name} (${ownName})` : profile.name;

  return (
    <>
      <Head>
        <title>{title}</title>
      </Head>
      <SidebarLayout sidebar={<ProfileSidebar nameInTitle />}>
        <section aria-label={t('home.about')} className="flex flex-col gap-3">
          {profile.status && (
            <p className="m-0 inline-flex items-center gap-2.5 self-start rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-muted">
              <span aria-hidden="true" className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              {profile.status}
            </p>
          )}
          {/* On phones the profile card above already shows the name. */}
          <h1 className="sr-only lg:hidden">{profile.name}</h1>
          <div className="hidden lg:flex lg:flex-col lg:gap-1">
            <PageTitle>{profile.name}</PageTitle>
            <PublishedAs />
          </div>
          {profile.bio.map((paragraph, i) => (
            <p key={i} className="m-0 max-w-[760px] text-[17px] leading-relaxed text-muted">
              {paragraph}
            </p>
          ))}
          {profile.interests.length > 0 && (
            <ul aria-label={t('home.interests')} className="flex flex-wrap gap-2 pt-1">
              {profile.interests.map((interest) => (
                <li key={interest} className="rounded-full bg-chip px-3 py-1.5 text-[13px] font-semibold">
                  {interest}
                </li>
              ))}
            </ul>
          )}
        </section>

        {selected.length > 0 && (
          <section aria-labelledby="pub-h">
            <SectionHeading id="pub-h" action={<TextLink href="/research">{t('home.allResearch')}</TextLink>}>
              {t('home.selected')}
            </SectionHeading>
            <div className="flex flex-col gap-3 pt-2">
              {selected.map((pub, i) => (
                <PublicationItem key={`${pub.title}|${i}`} pub={pub} />
              ))}
            </div>
            {underReview > 0 && (
              <p className="m-0 pt-3">
                <TextLink href="/research#under-review">{underReviewLine} →</TextLink>
              </p>
            )}
          </section>
        )}

        {news.length > 0 && (
          <section aria-labelledby="news-h">
            <SectionHeading
              id="news-h"
              action={
                news.length > UPDATES_SHOWN && (
                  <button
                    type="button"
                    onClick={() => setShowAll((v) => !v)}
                    aria-expanded={showAll}
                    aria-controls="news-list"
                    className="text-sm font-semibold text-accent-ink hover:underline"
                  >
                    {showAll ? t('home.showFewer') : t('home.showAll', { n: news.length })}
                  </button>
                )
              }
            >
              {t('home.updates')}
            </SectionHeading>
            <ul id="news-list" className="flex max-w-[820px] flex-col">
              {updates.map((item, i) => (
                <li key={`${item.date}|${item.text}|${i}`} className="grid grid-cols-[76px_minmax(0,1fr)] gap-4 py-2 text-[15px] leading-relaxed">
                  <span className="font-semibold tabular-nums text-muted">{item.date}</span>
                  {item.href ? (
                    item.href.startsWith('/') ? (
                      <Link href={item.href} className="text-ink underline decoration-line underline-offset-4 hover:text-accent-ink hover:decoration-accent">
                        {item.text}
                      </Link>
                    ) : (
                      <a href={item.href} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-line underline-offset-4 hover:text-accent-ink hover:decoration-accent">
                        {item.text}
                      </a>
                    )
                  ) : (
                    <span>{item.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

      </SidebarLayout>
    </>
  );
}

// Rendered on the server from Admin → Site content; refreshed right after
// every admin save, and at least every 5 minutes.
export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: { site: await loadSiteForPage(toLocale(locale)) },
  revalidate: 300,
});
