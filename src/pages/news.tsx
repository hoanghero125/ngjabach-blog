import Head from 'next/head';
import Link from 'next/link';
import type { GetStaticProps } from 'next';
import { DocLayout } from '@/components/Blocks';
import { useSite } from '@/context/SiteContext';
import { useT } from '@/lib/i18n';
import { loadSiteForPage } from '@/lib/site/load';
import { toLocale } from '@/lib/site/localize';
import type { NewsItem } from '@/lib/site/schema';

// News: every dated update, newest first, grouped by year (Home shows the latest five).
// An update with a photo shows it beside its line in a thin gilded frame with a caption;
// the others stay one line, so the page stays dense and in date order.

const yearOf = (item: NewsItem) => item.date.match(/(\d{4})(?!.*\d{4})/)?.[1] ?? '';

function UpdateText({ item }: { item: NewsItem }) {
  const cls = 'text-ink transition-colors hover:text-accent-ink';
  if (!item.href) return <span>{item.text}</span>;
  const arrow = <span aria-hidden="true" className="text-faint"> →</span>;
  return item.href.startsWith('/') ? (
    <Link href={item.href} className={cls}>
      {item.text}
      {arrow}
    </Link>
  ) : (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls}>
      {item.text}
      {arrow}
    </a>
  );
}

function Plate({ item }: { item: NewsItem }) {
  return (
    <figure className="plate m-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.photo} alt={item.caption || item.text} loading="lazy" className="block aspect-[3/2] w-full object-cover" />
      <i aria-hidden="true" className="plate-corner tl" />
      <i aria-hidden="true" className="plate-corner tr" />
      <i aria-hidden="true" className="plate-corner bl" />
      <i aria-hidden="true" className="plate-corner br" />
      {item.caption && <figcaption>{item.caption}</figcaption>}
    </figure>
  );
}

export default function News() {
  const t = useT();
  const { profile, news } = useSite();
  const years = [...new Set(news.map(yearOf))];

  return (
    <>
      <Head>
        <title>{`${t('news.title')} · ${profile.name}`}</title>
      </Head>
      <DocLayout title={t('news.title')} intro={<p className="m-0 text-base leading-relaxed text-muted">{t('news.intro')}</p>}>
        {news.length === 0 ? (
          <p className="text-muted">{t('blog.empty')}</p>
        ) : (
          years.map((year) => (
            <section key={year || 'undated'} aria-labelledby={`y-${year}`}>
              <h2 id={`y-${year}`} className="m-0 border-b border-line pb-2 text-[13px] font-bold tracking-[0.16em] text-accent-ink">
                {year}
              </h2>
              <ul className="m-0 list-none p-0">
                {news
                  .filter((item) => yearOf(item) === year)
                  .map((item, i) => (
                    <li
                      key={`${item.date}|${item.text}|${i}`}
                      className={`grid gap-x-4 gap-y-3 border-b border-dashed border-line py-2.5 text-[15px] leading-relaxed ${
                        item.photo ? 'grid-cols-[76px_minmax(0,1fr)] sm:grid-cols-[76px_minmax(0,1fr)_260px] sm:py-3.5' : 'grid-cols-[76px_minmax(0,1fr)]'
                      }`}
                    >
                      <span className="font-semibold tabular-nums text-muted">{item.date}</span>
                      <p className="m-0">
                        <UpdateText item={item} />
                      </p>
                      {item.photo && (
                        <div className="col-span-2 sm:col-span-1">
                          <Plate item={item} />
                        </div>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          ))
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
