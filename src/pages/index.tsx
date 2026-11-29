import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import ProfileSidebar from '@/components/ProfileSidebar';
import { Motes, PageTitle, PublicationItem, SectionHeading, SidebarLayout, TextLink } from '@/components/Blocks';
import { AwardTile, isCardTier } from '@/components/Tiers';
import { useT } from '@/lib/i18n';
import { toLocale } from '@/lib/site/localize';
import type { GetStaticProps } from 'next';
import { useSite } from '@/context/SiteContext';
import { loadSiteForPage } from '@/lib/site/load';
import { AWARD_GROUPS } from '@/lib/site/schema';

const UPDATES_SHOWN = 5;
const HIGHLIGHTS_SHOWN = 3;

export default function Home() {
  const t = useT();
  const { profile, news, publications, awards } = useSite();
  const [showAll, setShowAll] = useState(false);
  const selected = publications.filter((p) => p.selected);
  const highlights = awards
    .filter((a) => isCardTier(a.tier) && (a.group || AWARD_GROUPS[0]) === AWARD_GROUPS[0])
    .sort((a, b) => (a.tier === b.tier ? 0 : a.tier === 'gold' ? -1 : 1))
    .slice(0, HIGHLIGHTS_SHOWN);
  const updates = showAll ? news : news.slice(0, UPDATES_SHOWN);

  return (
    <>
      <Head>
        <title>{profile.name}</title>
      </Head>
      <Motes />
      <SidebarLayout sidebar={<ProfileSidebar />}>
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
          <div className="hidden lg:block">
            <PageTitle>{profile.name}</PageTitle>
          </div>
          {profile.bio.map((paragraph, i) => (
            <p key={i} className="m-0 max-w-[720px] text-[17px] leading-relaxed text-muted">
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
            <ul id="news-list" className="flex flex-col">
              {updates.map((item, i) => (
                <li key={`${item.date}|${item.text}|${i}`} className="grid grid-cols-[76px_minmax(0,1fr)] gap-4 py-2 text-[15px] leading-relaxed">
                  <span className="font-semibold tabular-nums text-accent-ink">{item.date}</span>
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
          </section>
        )}

        {highlights.length > 0 && (
          <section aria-labelledby="hl-h">
            <SectionHeading id="hl-h" action={<TextLink href="/cv#awards">{t('home.allHonors')}</TextLink>}>
              {t('home.highlights')}
            </SectionHeading>
            <div className="grid gap-3 pt-2 sm:grid-cols-2 xl:grid-cols-3">
              {highlights.map((award, i) => (
                // With three, the first (the top tier) spans the row until there is room for three across.
                <div key={`${award.title}|${award.detail}|${i}`} className={i === 0 && highlights.length === 3 ? 'sm:col-span-2 xl:col-span-1' : ''}>
                  <AwardTile award={award} />
                </div>
              ))}
            </div>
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
