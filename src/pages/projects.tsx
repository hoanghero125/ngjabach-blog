import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import { Award as AwardIcon } from 'lucide-react';
import { Motes, PageTitle, StatusPill } from '@/components/Blocks';
import type { GetStaticProps } from 'next';
import { useSite } from '@/context/SiteContext';
import { loadSiteForPage } from '@/lib/site/load';
import { PROJECT_CATEGORIES } from '@/lib/site/schema';
import { useT } from '@/lib/i18n';
import { toLocale } from '@/lib/site/localize';

export default function Projects() {
  const t = useT();
  const { profile, projects } = useSite();
  // Only offer the categories that have projects.
  const filters = ['All', ...PROJECT_CATEGORIES.filter((c) => projects.some((p) => p.category === c))];
  const [filter, setFilter] = useState('All');
  const shown = filter === 'All' ? projects : projects.filter((p) => p.category === filter);

  return (
    <>
      <Head>
        <title>{`${t('projects.title')} · ${profile.name}`}</title>
      </Head>
      <Motes />
      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-6 pb-16 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[640px] flex-col gap-2">
            <PageTitle>{t('projects.title')}</PageTitle>
            <p className="m-0 text-base leading-relaxed text-muted">{t('projects.intro')}</p>
          </div>
          <div role="group" aria-label={t('projects.filter')} className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`min-h-10 rounded-full px-3.5 text-sm transition-colors ${
                  filter === f ? 'bg-accent font-bold text-on-accent' : 'border border-line bg-surface font-semibold text-ink hover:bg-chip'
                }`}
              >
                {f === 'All' ? t('projects.all') : t.value(f)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((project, i) => (
            <article key={`${project.name}|${i}`} className="flex flex-col gap-2 rounded-[22px] border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-accent-ink">
                  {t.value(project.category)}
                  {project.year && <span className="font-semibold text-faint"> · {project.year}</span>}
                </p>
                {project.status && <StatusPill status={project.status} />}
              </div>
              <h2 className="m-0 text-lg font-bold">{project.name}</h2>
              {project.highlight && (
                <p className="m-0 flex items-start gap-1.5 text-[13.5px] font-semibold text-ink">
                  <AwardIcon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
                  {project.highlight}
                </p>
              )}
              <p className="m-0 flex-1 text-sm leading-relaxed text-muted">{project.description}</p>
              {project.tech.length > 0 && (
                <ul aria-label={t('projects.tech')} className="flex flex-wrap gap-1.5">
                  {project.tech.map((t) => (
                    <li key={t} className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-semibold">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-4 pt-1 text-sm font-semibold">
                {project.links.map((link) =>
                  link.href.startsWith('/') ? (
                    <Link key={link.label} href={link.href} className="text-accent-ink hover:underline">
                      {link.label}
                    </Link>
                  ) : (
                    <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">
                      {link.label}
                    </a>
                  )
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}

// Rendered on the server from Admin → Site content; refreshed right after
// every admin save, and at least every 5 minutes.
export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: { site: await loadSiteForPage(toLocale(locale)) },
  revalidate: 300,
});
