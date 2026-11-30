// Server-only: published blog posts for getStaticProps (/blog and /post/[slug]), so the pages
// arrive with their text, title and description already in the HTML (search engines, link
// previews). Import this ONLY from getStaticProps (it pulls in mongoose).
// The API handlers refresh these pages after every post change (refreshPostPages in lib/blogs.js).
import dbConnect from '@/lib/db';
import BlogModel from '@/lib/models/Blog';
import { isSlug } from '@/lib/validate';
import { stripComments } from '@/lib/text';

export interface PostData {
  _id: string;
  title: string;
  slug: string;
  content: string;
  createdAt: string;
  publishedAt: string | null;
  published: boolean;
  category: string;
  tags: string[];
}

export interface PostLink {
  slug: string;
  title: string;
}

type Doc = Record<string, unknown> & { _id: unknown; createdAt?: Date; publishedAt?: Date };

const plain = (b: Doc): PostData => ({
  _id: String(b._id),
  title: String(b.title || ''),
  slug: String(b.slug || ''),
  content: stripComments(String(b.content || '')), // the author's notes-to-self stay on the server
  createdAt: b.createdAt ? new Date(b.createdAt).toISOString() : new Date(0).toISOString(),
  publishedAt: b.publishedAt ? new Date(b.publishedAt).toISOString() : null,
  published: b.published !== false,
  category: String(b.category || ''),
  tags: Array.isArray(b.tags) ? b.tags.map(String) : [],
});

const atBuild = () => process.env.NEXT_PHASE === 'phase-production-build';

/** Published posts, top of the blog first. Null if the database is unreachable during the build. */
export async function loadPublishedPosts(): Promise<PostData[] | null> {
  try {
    await dbConnect();
    const docs = (await BlogModel.find({ published: { $ne: false } }).sort({ order: -1 }).lean()) as Doc[];
    return docs.map(plain);
  } catch (err) {
    if (atBuild()) return null;
    throw err; // at runtime Next.js keeps serving the last good page
  }
}

/**
 * One post page. `exists` is false when no post has this slug (the page is a 404).
 * A draft exists but is not public: `post` is null and the page loads it in the browser,
 * where only the logged-in admin can read it (preview).
 */
export async function loadPostPage(slug: string): Promise<{ exists: boolean; post: PostData | null; prev: PostLink | null; next: PostLink | null }> {
  const none = { exists: false, post: null, prev: null, next: null };
  if (!isSlug(slug)) return none;
  await dbConnect();
  const doc = (await BlogModel.findOne({ slug: { $eq: slug } }).lean()) as Doc | null;
  if (!doc) return none;
  // A draft is not a public page: the same answer as no post at all (no way to learn it exists).
  if (doc.published === false) return none;
  const list = (await BlogModel.find({ published: { $ne: false } }).sort({ order: -1 }).select('slug title').lean()) as Doc[];
  const i = list.findIndex((b) => b.slug === slug);
  const link = (b?: Doc): PostLink | null => (b ? { slug: String(b.slug), title: String(b.title) } : null);
  // The blog lists the newest at the top: "previous" is the one below, "next" the one above.
  return { exists: true, post: plain(doc), prev: link(list[i + 1]), next: i > 0 ? link(list[i - 1]) : null };
}
