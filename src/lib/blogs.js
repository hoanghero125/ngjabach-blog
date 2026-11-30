const Blog = require('./models/Blog');
const { createMemo } = require('./public-api');

// What the public post APIs remember briefly in a warm function (a burst of requests costs one
// database read). Cleared on every post change in this instance (refreshPostPages); other instances
// forget within 15 seconds.
const publicPosts = createMemo({ ttlMs: 15 * 1000, maxEntries: 1 });
const postsBySlug = createMemo({ ttlMs: 15 * 1000, maxEntries: 32 });

// Appends -1, -2, ... until the slug is unused by any other post.
async function generateUniqueSlug(baseSlug, excludeId = null) {
  let slug = baseSlug;
  let count = 0;
  const filter = (s) => (excludeId ? { slug: s, _id: { $ne: excludeId } } : { slug: s });
  while (await Blog.exists(filter(slug))) {
    count++;
    slug = `${baseSlug}-${count}`;
  }
  return slug;
}

// Rewrites `order` so the given id list (top of the page first) is stored as
// n-1 ... 0, matching the descending sort used by GET /api/blogs.
async function writeOrder(idsTopFirst) {
  const n = idsTopFirst.length;
  if (n === 0) return;
  await Blog.bulkWrite(
    idsTopFirst.map((id, i) => ({
      updateOne: { filter: { _id: id }, update: { $set: { order: n - 1 - i } } },
    }))
  );
}

// Rebuild the blog list and the post pages right after a change (they are static pages,
// otherwise refreshed every 5 minutes). Every published post is refreshed, because a change
// can move the "previous / next" links of its neighbours; `slugs` adds pages that just
// stopped existing or being public (an old slug, a deleted post), so they turn into 404s.
// A page that is now a 404 makes res.revalidate reject; that is expected, so failures are
// only counted. Returns true when every page refreshed.
async function refreshPostPages(res, slugs = []) {
  publicPosts.clear();
  postsBySlug.clear();
  const posts = await Blog.find({ published: { $ne: false } }).select('slug');
  const paths = new Set(['/blog', '/vi/blog']);
  for (const slug of [...slugs, ...posts.map((b) => b.slug)]) {
    if (!slug) continue;
    paths.add(`/post/${slug}`);
    paths.add(`/vi/post/${slug}`);
  }
  const results = await Promise.allSettled([...paths].map((p) => res.revalidate(p)));
  return results.every((r) => r.status === 'fulfilled');
}

module.exports = { generateUniqueSlug, writeOrder, refreshPostPages, publicPosts, postsBySlug };
