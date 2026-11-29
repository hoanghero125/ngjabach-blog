import { useEffect, useState } from 'react';
import axios from 'axios';
import type { PostSummary } from '@/components/Blocks';
import { excerpt, readingTime } from '@/lib/text';

export interface ApiBlog {
  _id: string;
  slug: string;
  title: string;
  content: string;
  createdAt: string;
  publishedAt?: string | null;
  category?: string;
  tags?: string[];
}

export type PostWithTags = PostSummary & { tags: string[] };

/** A post as the blog list shows it. */
export const toSummary = (b: ApiBlog): PostWithTags => ({
  _id: b._id,
  slug: b.slug,
  title: b.title,
  createdAt: b.publishedAt || b.createdAt,
  category: b.category,
  tags: b.tags || [],
  summary: excerpt(b.content),
  minutes: readingTime(b.content),
});

/**
 * All published posts (in the order set in the admin panel) as light summaries. The page
 * usually gets them from the server (`initial`); without them it loads them in the browser.
 */
export function usePosts(initial?: PostWithTags[] | null) {
  const [posts, setPosts] = useState<PostWithTags[]>(initial ?? []);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(initial ? 'ready' : 'loading');
  const fromServer = Boolean(initial);

  useEffect(() => {
    if (fromServer) return;
    let cancelled = false;
    axios
      .get<ApiBlog[]>('/api/blogs')
      .then((res) => {
        if (cancelled) return;
        setPosts(res.data.map(toSummary));
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
  }, [fromServer]);

  return { posts: initial ?? posts, status: initial ? ('ready' as const) : status };
}
