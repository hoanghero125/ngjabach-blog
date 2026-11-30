import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { Copy } from 'lucide-react';
import { CategoryTag, formatDate } from '@/components/Blocks';
import { useSite } from '@/context/SiteContext';
import { useT } from '@/lib/i18n';
import { findCategory } from '@/lib/categories';
import { markdownComponents, rehypePlugins, remarkPlugins } from '@/lib/markdown';
import { excerpt, readingTime, stripComments } from '@/lib/text';
import { loadPostPage, type PostData, type PostLink } from '@/lib/posts';
import { loadSiteForPage } from '@/lib/site/load';
import { toLocale } from '@/lib/site/localize';

interface Blog {
  _id: string;
  title: string;
  slug: string;
  content: string;
  createdAt: string;
  publishedAt?: string | null;
  published?: boolean;
  category?: string;
  tags?: string[];
}

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface Props {
  /** The published post, from the server. Null for a draft: the browser loads it (admin preview). */
  post?: PostData | null;
  prev?: PostLink | null;
  next?: PostLink | null;
}

export default function BlogPost({ post = null, prev = null, next = null }: Props) {
  const t = useT();
  const { profile } = useSite();
  const router = useRouter();
  const { slug } = router.query;
  const fromServer = Boolean(post && post.slug === slug);
  const [fetched, setFetched] = useState<{ slug: string; blog: Blog | null } | null>(null);
  const [fetchedNeighbours, setFetchedNeighbours] = useState<{ prev?: PostLink; next?: PostLink }>({});
  const blog: Blog | null = fromServer ? post : fetched && fetched.slug === slug ? fetched.blog : null;
  const loading = !fromServer && !(fetched && fetched.slug === slug);
  const neighbours = fromServer ? { prev: prev ?? undefined, next: next ?? undefined } : fetchedNeighbours;
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const articleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setProgress(total > 0 ? (window.scrollY / total) * 100 : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A draft is not in the static page: load it here (only the logged-in admin gets it back).
  useEffect(() => {
    if (typeof slug !== 'string' || fromServer) return;
    // Ignore responses that arrive after the reader has moved to another post.
    let cancelled = false;

    axios
      .get<Blog>(`/api/blogs/slug/${encodeURIComponent(slug)}`)
      .then((res) => !cancelled && setFetched({ slug, blog: res.data }))
      .catch(() => !cancelled && setFetched({ slug, blog: null }));

    axios
      .get<Blog[]>('/api/blogs')
      .then((res) => {
        if (cancelled) return;
        const i = res.data.findIndex((b) => b.slug === slug);
        setFetchedNeighbours(i === -1 ? {} : { prev: res.data[i + 1], next: res.data[i - 1] });
      })
      .catch(() => !cancelled && setFetchedNeighbours({}));

    return () => {
      cancelled = true;
    };
  }, [slug, fromServer]);

  // Build the table of contents from the rendered headings, then jump to #section links.
  useEffect(() => {
    if (!blog || !articleRef.current) return;
    const headings = [...articleRef.current.querySelectorAll<HTMLElement>('h2[id], h3[id]')];
    setToc(headings.map((h) => ({ id: h.id, text: h.textContent || '', level: h.tagName === 'H3' ? 3 : 2 })));

    const hash = window.location.hash.slice(1);
    if (hash) document.getElementById(decodeURIComponent(hash))?.scrollIntoView({ behavior: 'smooth' });

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActiveId(visible[0].target.id);
      },
      { rootMargin: '0px 0px -70% 0px' }
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [blog]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked; nothing to do.
    }
  };

  const category = findCategory(blog?.category);

  return (
    <>
      <div aria-hidden="true" className="fixed left-0 top-0 z-50 h-[3px] bg-accent transition-[width] duration-75" style={{ width: `${progress}%` }} />

      {loading ? (
        <div className="mx-auto w-full max-w-[720px] px-6 py-12">
          <div className="h-10 w-3/4 animate-pulse rounded-xl bg-surface" />
          <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-surface" />
          <div className="mt-10 h-64 animate-pulse rounded-2xl bg-surface" />
        </div>
      ) : !blog ? (
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3 px-6 py-16">
          <h1 className="font-display text-3xl font-semibold">{t('post.notFound')}</h1>
          <p className="text-muted">
            {t('post.moved')}{' '}
            <Link href="/blog" className="font-semibold text-accent-ink hover:underline">
              {t('post.browse')}
            </Link>
          </p>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[1100px] justify-center gap-12 px-6 pb-16 pt-9">
          <Head>
            <title>{`${blog.title} · ${profile.name}`}</title>
            <meta key="description" name="description" content={excerpt(blog.content)} />
          </Head>

          <article className="min-w-0 max-w-[720px] flex-1">
            {blog.published === false && (
              <p role="status" className="mb-5 rounded-xl border border-accent/50 bg-accent/10 px-4 py-2.5 text-sm font-semibold text-accent-ink">
                {t('post.draft')}
              </p>
            )}
            <nav aria-label={t('post.breadcrumb')} className="mb-3.5 text-sm text-faint">
              <Link href="/blog" className="font-semibold text-accent-ink hover:underline">
                {t('blog.title')}
              </Link>
              {category && (
                <>
                  {' '}
                  <span aria-hidden="true">/</span> {t.value(category.label)}
                </>
              )}
            </nav>
            <h1 className="soft m-0 font-display text-[34px] font-semibold leading-tight md:text-[40px]">{blog.title}</h1>
            <div className="mt-3.5 flex flex-wrap items-center gap-2.5 text-sm text-faint">
              <span>{formatDate(blog.publishedAt || blog.createdAt, { month: 'long', day: 'numeric', year: 'numeric' }, t.locale)}</span>
              <span aria-hidden="true">·</span>
              <span>{t('post.minRead', { n: readingTime(blog.content) })}</span>
              {category && (
                <span className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-bold text-ink">
                  <CategoryTag slug={blog.category} />
                </span>
              )}
              {(blog.tags || []).map((tag) => (
                <span key={tag} className="rounded-full border border-line px-2.5 py-0.5 text-xs">
                  {tag}
                </span>
              ))}
              <button
                type="button"
                onClick={handleCopyLink}
                className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:bg-chip hover:text-ink"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? t('post.copied') : t('post.copy')}
              </button>
            </div>

            <div ref={articleRef} className="mt-8">
              <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={markdownComponents}>
                {stripComments(blog.content)}
              </ReactMarkdown>
            </div>

            <aside aria-label={t('post.aboutAuthor')} className="mt-10 flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4">
              <span className="bookplate shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={profile.photo} alt="" className="h-[60px] w-[60px] object-cover" />
              </span>
              <div className="min-w-0">
                <p className="m-0 font-bold">{profile.name}</p>
                <p className="m-0 mt-0.5 text-sm text-muted">
                  {profile.roles.join(' · ')}.{' '}
                  <Link href="/" className="font-semibold text-accent-ink hover:underline">
                    {t('post.aboutMe')}
                  </Link>
                </p>
              </div>
            </aside>

            {(neighbours.prev || neighbours.next) && (
              <nav aria-label={t('post.more')} className="mt-4 grid gap-3 sm:grid-cols-2">
                {neighbours.prev ? (
                  <Link href={`/post/${neighbours.prev.slug}`} className="flex flex-col gap-1 rounded-2xl border border-line p-4 text-ink hover:border-accent">
                    <span className="text-[13px] text-faint">{t('post.previous')}</span>
                    <span className="font-bold">{neighbours.prev.title}</span>
                  </Link>
                ) : (
                  <span />
                )}
                {neighbours.next && (
                  <Link href={`/post/${neighbours.next.slug}`} className="flex flex-col gap-1 rounded-2xl border border-line p-4 text-right text-ink hover:border-accent">
                    <span className="text-[13px] text-faint">{t('post.next')}</span>
                    <span className="font-bold">{neighbours.next.title}</span>
                  </Link>
                )}
              </nav>
            )}
          </article>

          {toc.length > 1 && (
            <nav aria-label={t('post.onThisPage')} className="sticky top-6 hidden max-h-[calc(100vh-3rem)] w-[220px] shrink-0 self-start overflow-y-auto text-sm xl:block">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-accent-ink">{t('post.onThisPage')}</p>
              <ol className="flex flex-col border-l-2 border-line">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`-ml-0.5 flex min-h-8 items-center border-l-2 py-1 pr-2 leading-snug ${
                        item.level === 3 ? 'pl-6' : 'pl-3'
                      } ${activeId === item.id ? 'border-accent font-semibold text-ink' : 'border-transparent text-muted hover:text-ink'}`}
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      )}
    </>
  );
}

// Published posts are rendered on the server the first time they are asked for, then kept as
// static pages, refreshed after every post change (lib/blogs.js) and at least every 5 minutes.
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps = async ({ params, locale }) => {
  const page = await loadPostPage(String(params?.slug ?? ''));
  if (!page.exists) return { notFound: true, revalidate: 60 };
  return {
    props: { site: await loadSiteForPage(toLocale(locale)), post: page.post, prev: page.prev, next: page.next },
    revalidate: 300,
  };
};
