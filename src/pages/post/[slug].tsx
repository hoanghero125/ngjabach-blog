import type { GetStaticPaths, GetStaticProps } from 'next';
import PostView, { type Props } from '@/components/PostView';
import { loadPostPage } from '@/lib/posts';
import { loadSiteForPage } from '@/lib/site/load';
import { toLocale } from '@/lib/site/localize';

// A published post. Drafts are a 404 here, exactly like a post that does not exist, so nobody can
// learn that a draft exists by guessing its address; the admin previews drafts at /admin/preview/<slug>.
export default function BlogPost(props: Props) {
  return <PostView {...props} />;
}

// Published posts are rendered on the server the first time they are asked for, then kept as
// static pages, refreshed after every post change (lib/blogs.js) and at least every 5 minutes.
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps = async ({ params, locale }) => {
  const page = await loadPostPage(String(params?.slug ?? ''));
  if (!page.exists || !page.post) return { notFound: true, revalidate: 60 };
  return {
    props: { site: await loadSiteForPage(toLocale(locale)), post: page.post, prev: page.prev, next: page.next },
    revalidate: 300,
  };
};
