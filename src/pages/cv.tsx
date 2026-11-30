import Head from 'next/head';
import { Download } from 'lucide-react';
import type { GetStaticProps } from 'next';
import { Entry, PublicationItem, PublishedAs, SectionHeading } from '@/components/Blocks';
import { HonorsList } from '@/components/Honors';
import { LinkIcon } from '@/components/Icons';
import { useSite } from '@/context/SiteContext';
import { useT } from '@/lib/i18n';
import { loadSiteForPage } from '@/lib/site/load';
import { toLocale } from '@/lib/site/localize';
import type { RowEntry, SkillGroup, TimelineEntry } from '@/lib/site/schema';

// The CV. Every entry has the same plain shape as Education: title and date,
// organisation, brief; no boxes, no colours.
//   1. Two columns: education, research experience, skills | publications, research projects.
//      (On phones skills come after the projects, so the papers stay near the top.)
//   2. Full width, entries flowing in two columns: honors, leadership and service, courses.

const isPending = (status: string) => /review|prep|submitted/i.test(status);
// A project that is also a paper (e.g. HERMES) is listed once, under Publications.
const norm = (s: string) => s.trim().toLowerCase();

const place = (e: TimelineEntry) => [e.org, e.location].filter(Boolean).join(' · ');

function Timeline({ items }: { items: TimelineEntry[] }) {
  return (
    <ul>
      {items.map((e, i) => (
        <Entry key={`${e.title}|${e.org}|${i}`} title={e.title} date={e.period} org={place(e)} brief={e.summary} />
      ))}
    </ul>
  );
}

/** Rows that flow into two columns on wide screens. */
function Rows({ items }: { items: RowEntry[] }) {
  return (
    <ul className="gap-x-12 lg:columns-2">
      {items.map((e, i) => (
        <Entry key={`${e.title}|${e.detail}|${e.year}|${i}`} title={e.title} date={e.year} org={e.detail} brief={e.note} flow compact />
      ))}
    </ul>
  );
}

function Skills({ skills }: { skills: SkillGroup[] }) {
  return (
    <dl className="m-0 grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-1.5 pt-1 text-[13.5px] sm:grid-cols-[184px_minmax(0,1fr)]">
      {skills.map((group, i) => (
        <div key={`${group.group}|${i}`} className="contents">
          <dt className="font-semibold text-ink max-sm:pt-1.5">{group.group}</dt>
          <dd className="m-0 leading-relaxed text-muted">{group.items.join(', ')}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`}>
      <SectionHeading id={`${id}-h`} dense>
        {title}
      </SectionHeading>
      {children}
    </section>
  );
}

export default function CV() {
  const t = useT();
  const { profile, publications, education, researchExperience, workExperience, awards, service, courses, skills, projects } = useSite();
  const researchProjects = projects.filter(
    (p) => p.category === 'Research' && !publications.some((pub) => norm(pub.title) === norm(p.name) || norm(pub.title).startsWith(`${norm(p.name)}:`)),
  );
  const skillsSection = (id: string) =>
    skills.length > 0 && (
      <Section id={id} title={t('cv.skills')}>
        <Skills skills={skills} />
      </Section>
    );

  return (
    <>
      <Head>
        <title>{`${t('cv.title')} · ${profile.name}`}</title>
      </Head>
      <div className="relative mx-auto w-full max-w-[1280px] px-6 pb-16 pt-9">
        <header className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-center sm:gap-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.photo}
            alt={profile.name}
            className="h-[104px] w-[104px] shrink-0 rounded-[24px] border-2 border-accent object-cover shadow-glow"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.18em] text-accent-ink">{t('cv.title')}</p>
            <h1 className="soft m-0 font-display text-[34px] font-semibold leading-tight">{profile.name}</h1>
            <PublishedAs className="-mt-1" />
            <p className="m-0 text-[14px] leading-relaxed text-muted">{[...profile.roles, profile.location].filter(Boolean).join(' · ')}</p>
            <ul aria-label={t('cv.contact')} className="flex flex-wrap gap-x-5 gap-y-1 text-[13.5px]">
              {profile.email && (
                <li>
                  <a href={`mailto:${profile.email}`} className="inline-flex min-h-8 items-center gap-1.5 text-ink hover:text-accent-ink">
                    <LinkIcon icon="mail" className="h-4 w-4" />
                    {profile.email}
                  </a>
                </li>
              )}
              {profile.links
                .filter((l) => l.href !== `mailto:${profile.email}`)
                .map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="inline-flex min-h-8 items-center gap-1.5 text-ink hover:text-accent-ink"
                    >
                      <LinkIcon icon={link.icon} className="h-4 w-4" />
                      {link.href.startsWith('mailto:') ? link.href.slice('mailto:'.length) : link.label}
                    </a>
                  </li>
                ))}
            </ul>
            {profile.interests.length > 0 && (
              <ul aria-label={t('cv.interests')} className="flex flex-wrap gap-1.5 pt-1">
                {profile.interests.map((interest) => (
                  <li key={interest} className="rounded-full bg-chip px-2.5 py-1 text-[12px] font-semibold">
                    {interest}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {profile.cvPdf && (
            <a
              href={profile.cvPdf}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-accent px-5 text-[14px] font-bold text-on-accent transition-opacity hover:opacity-90 sm:self-center"
            >
              <Download className="h-4 w-4" /> {t('side.downloadCv')}
            </a>
          )}
        </header>

        {/* 1. Education, research and skills | publications and research projects */}
        <div className="grid gap-x-12 gap-y-8 pt-8 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-8">
            {education.length > 0 && (
              <Section id="education" title={t('cv.education')}>
                <Timeline items={education} />
              </Section>
            )}
            {researchExperience.length > 0 && (
              <Section id="research" title={t('cv.researchExperience')}>
                <Timeline items={researchExperience} />
              </Section>
            )}
            {workExperience.length > 0 && (
              <Section id="work" title={t('cv.workExperience')}>
                <Timeline items={workExperience} />
              </Section>
            )}
            <div className="hidden lg:block">{skillsSection('skills')}</div>
          </div>
          <div className="flex min-w-0 flex-col gap-8">
            {publications.length > 0 && (
              <Section id="publications" title={t('cv.publications')}>
                <ol className="flex flex-col">
                  {publications.map((pub, i) => (
                    <li key={`${pub.title}|${i}`} className="grid grid-cols-[26px_minmax(0,1fr)] border-b border-dashed border-line py-2.5 first:pt-1 last:border-b-0">
                      <span className="pt-px text-[12.5px] font-semibold tabular-nums text-faint">[{i + 1}]</span>
                      <PublicationItem pub={pub} dense />
                    </li>
                  ))}
                </ol>
                {publications.some((p) => isPending(p.status)) && <p className="m-0 pl-[26px] pt-1 text-[12.5px] text-faint">{t('pub.withheld')}</p>}
              </Section>
            )}
            {researchProjects.length > 0 && (
              <Section id="projects" title={t('cv.projects')}>
                <ul>
                  {researchProjects.map((p, i) => (
                    <Entry key={`${p.name}|${i}`} title={p.name} date={p.year} org={p.highlight} brief={p.description} />
                  ))}
                </ul>
              </Section>
            )}
            <div className="lg:hidden">{skillsSection('skills-m')}</div>
          </div>
        </div>

        {/* 2. Full width, two columns inside */}
        <div className="flex flex-col gap-9 pt-9">
          {awards.length > 0 && (
            <Section id="awards" title={t('cv.honors')}>
              <HonorsList awards={awards} />
            </Section>
          )}
          {service.length > 0 && (
            <Section id="service" title={t('cv.service')}>
              <Rows items={service} />
            </Section>
          )}
          {courses.length > 0 && (
            <Section id="courses" title={t('cv.courses')}>
              <Rows items={courses} />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}

// Rendered on the server from Admin → Site content, once per language;
// refreshed right after every admin save, and at least every 5 minutes.
export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: { site: await loadSiteForPage(toLocale(locale)) },
  revalidate: 300,
});
