import Head from 'next/head';
import ProfileSidebar from '@/components/ProfileSidebar';
import { PageTitle, PublicationItem, SectionHeading, SidebarLayout } from '@/components/Blocks';
import { useT } from '@/lib/i18n';
import { toLocale } from '@/lib/site/localize';
import type { GetStaticProps } from 'next';
import { useSite } from '@/context/SiteContext';
import { loadSiteForPage } from '@/lib/site/load';

export default function Research() {
  const t = useT();
  const { profile, publications, ongoingWork } = useSite();
  // Accepted and published papers sit under their year; under review or in preparation below.
  const isPending = (status: string) => /review|prep|submitted/i.test(status);
  const published = publications.filter((p) => !isPending(p.status));
  const pending = publications.filter((p) => isPending(p.status));
  const years = [...new Set(published.map((p) => p.year))].sort((a, b) => b - a);

  const sections = [
    { id: 'interests', label: t('research.interests') },
    { id: 'pubs', label: t('research.publications'), show: publications.length > 0 },
    { id: 'ongoing', label: t('research.ongoing'), show: ongoingWork.length > 0 },
  ].filter((s) => s.show !== false);

  return (
    <>
      <Head>
        <title>{`${t('research.title')} · ${profile.name}`}</title>
      </Head>
      <SidebarLayout
        sidebar={
          <div className="hidden lg:block">
          <ProfileSidebar showLinks={false}>
            <nav aria-label={t('research.onThisPage')} className="flex flex-col border-l-2 border-line pl-3 text-sm">
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="flex min-h-9 items-center text-muted hover:text-ink">
                  {s.label}
                </a>
              ))}
            </nav>
          </ProfileSidebar>
          </div>
        }
      >
        <section id="interests" aria-labelledby="r-h" className="flex flex-col gap-3">
          <PageTitle>
            <span id="r-h">{t('research.title')}</span>
          </PageTitle>
          <p className="m-0 max-w-[760px] text-[17px] leading-relaxed text-muted">{profile.researchStatement}</p>
          <ul aria-label={t('research.interests')} className="flex flex-wrap gap-2 pt-1">
            {profile.interests.map((interest) => (
              <li key={interest} className="rounded-full bg-chip px-3 py-1.5 text-[13px] font-semibold">
                {interest}
              </li>
            ))}
          </ul>
        </section>

        {publications.length > 0 && (
          <section id="pubs" aria-labelledby="p-h">
            <SectionHeading id="p-h">{t('research.publications')}</SectionHeading>
            {years.map((year) => (
              <div key={year}>
                <h3 className="mb-2.5 mt-5 text-[13px] font-bold uppercase tracking-[0.16em] text-faint">{year}</h3>
                <div className="flex flex-col gap-3">
                  {published.filter((p) => p.year === year).map((pub, i) => (
                    <PublicationItem key={`${pub.title}|${i}`} pub={pub} />
                  ))}
                </div>
              </div>
            ))}
            {pending.length > 0 && (
              <div>
                <h3 className="mb-2.5 mt-6 text-[13px] font-bold uppercase tracking-[0.16em] text-faint">{t('research.underReview')}</h3>
                <p className="-mt-1 mb-2.5 text-[13px] text-faint">{t('pub.withheld')}</p>
                {/* Masked papers have little to show: a plain list, not cards, and no status pill under this heading. */}
                <ol className="flex flex-col">
                  {pending.map((pub, i) => (
                    <li key={`${pub.title}|${i}`} className="border-b border-dashed border-line py-2.5 first:pt-1 last:border-b-0">
                      <PublicationItem pub={pub} dense showStatus={false} />
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

        {ongoingWork.length > 0 && (
          <section id="ongoing" aria-labelledby="o-h">
            <SectionHeading id="o-h">{t('research.ongoing')}</SectionHeading>
            <div className="grid gap-3.5 pt-2 sm:grid-cols-2">
              {ongoingWork.map((w, i) => (
                <div key={`${w.name}|${i}`} className="flex flex-col gap-1.5 rounded-[18px] border border-line bg-surface p-4">
                  {w.org && <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-accent-ink">{w.org}</p>}
                  <h3 className="m-0 text-base font-bold">{w.name}</h3>
                  {w.description && <p className="m-0 text-sm leading-relaxed text-muted">{w.description}</p>}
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
