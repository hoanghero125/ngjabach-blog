import Head from 'next/head';
import Link from 'next/link';
import { DocLayout, isPending, PublicationItem, SectionHeading, StatusPill } from '@/components/Blocks';
import { useT } from '@/lib/i18n';
import { toLocale } from '@/lib/site/localize';
import type { GetStaticProps } from 'next';
import { useSite } from '@/context/SiteContext';
import { loadSiteForPage } from '@/lib/site/load';
import type { Project } from '@/lib/site/schema';

// The Research page: the research statement, publications, then the research systems and shared
// tasks (the Research projects, with their links), then any ongoing work not already listed.
// A plain document page like News: the title at the content's left edge, no sidebar.

const norm = (s: string) => s.trim().toLowerCase();

function SystemLinks({ project }: { project: Project }) {
  if (project.links.length === 0) return null;
  const cls = 'font-semibold text-accent-ink hover:underline';
  return (
    <span className="flex flex-wrap gap-3 pt-0.5 text-[12.5px]">
      {project.links.map((link) =>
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
    </span>
  );
}

export default function Research() {
  const t = useT();
  const { profile, publications, ongoingWork, projects } = useSite();
  // Accepted and published papers sit under their year; under review or in preparation below.
  const published = publications.filter((p) => !isPending(p.status));
  const pending = publications.filter((p) => isPending(p.status));
  const years = [...new Set(published.map((p) => p.year))].sort((a, b) => b - a);
  // A project that is also a paper (HERMES) is listed once, under Publications.
  const isPaper = (name: string) => publications.some((pub) => norm(pub.title) === norm(name) || norm(pub.title).startsWith(`${norm(name)}:`));
  const systems = projects.filter((p) => p.category === 'Research' && !isPaper(p.name));
  const ongoing = ongoingWork.filter((w) => !systems.some((s) => norm(s.name) === norm(w.name)));

  return (
    <>
      <Head>
        <title>{`${t('research.title')} · ${profile.name}`}</title>
      </Head>
      <DocLayout
        title={<span id="r-h">{t('research.title')}</span>}
        intro={
          <>
            <p className="m-0 max-w-[650px] text-[17px] leading-relaxed text-muted">{profile.researchStatement}</p>
            <ul aria-label={t('research.interests')} className="flex flex-wrap gap-2 pt-1">
              {profile.interests.map((interest) => (
                <li key={interest} className="rounded-full bg-chip px-3 py-1.5 text-[13px] font-semibold">
                  {interest}
                </li>
              ))}
            </ul>
          </>
        }
      >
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
              <div id="under-review" className="scroll-mt-6">
                <h3 className="mb-2.5 mt-6 text-[13px] font-bold uppercase tracking-[0.16em] text-faint">{t('research.underReview')}</h3>
                <p className="-mt-1 mb-2.5 text-[13px] text-faint">{t('pub.withheld')}</p>
                {/* Masked papers have little to show: a plain list, not cards, and no status under this heading. */}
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

        {systems.length > 0 && (
          <section id="systems" aria-labelledby="s-h" className="scroll-mt-6">
            <SectionHeading id="s-h">{t('research.systems')}</SectionHeading>
            <ul>
              {systems.map((p, i) => (
                <li key={`${p.name}|${i}`} className="border-b border-dashed border-line py-3 first:pt-1 last:border-b-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="m-0 text-[15.5px] font-semibold leading-snug text-ink">{p.name}</h3>
                    <span className="flex shrink-0 items-baseline gap-3">
                      {p.status && <StatusPill status={p.status} />}
                      {p.year && <span className="text-[12.5px] tabular-nums text-muted">{p.year}</span>}
                    </span>
                  </div>
                  {p.highlight && <p className="m-0 mt-0.5 text-[13.5px] text-muted">{p.highlight}</p>}
                  {p.description && <p className="m-0 mt-1 text-[14px] leading-relaxed text-faint">{p.description}</p>}
                  <SystemLinks project={p} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {ongoing.length > 0 && (
          <section id="ongoing" aria-labelledby="o-h">
            <SectionHeading id="o-h">{t('research.ongoing')}</SectionHeading>
            <ul>
              {ongoing.map((w, i) => (
                <li key={`${w.name}|${i}`} className="border-b border-dashed border-line py-3 first:pt-1 last:border-b-0">
                  <h3 className="m-0 text-[15.5px] font-semibold leading-snug text-ink">{w.name}</h3>
                  {w.org && <p className="m-0 mt-0.5 text-[13.5px] text-muted">{w.org}</p>}
                  {w.description && <p className="m-0 mt-1 text-[14px] leading-relaxed text-faint">{w.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </DocLayout>
    </>
  );
}

// Rendered on the server from Admin → Site content; refreshed right after
// every admin save, and at least every 5 minutes.
export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: { site: await loadSiteForPage(toLocale(locale)) },
  revalidate: 300,
});
