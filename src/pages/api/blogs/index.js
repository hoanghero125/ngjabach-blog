const dbConnect = require('../../../lib/db');
const Blog = require('../../../lib/models/Blog');
const { requireAuth, getSessionUser } = require('../../../lib/auth');
const { validateBlogInput } = require('../../../lib/validate');
const { generateUniqueSlug, refreshPostPages, publicPosts } = require('../../../lib/blogs');
const { stripComments } = require('../../../lib/text');
const { redirectToCanonical, sharedCache } = require('../../../lib/public-api');

// GET /api/blogs          -> published posts (public)
// GET /api/blogs?all=1    -> every post including drafts (admin only)
async function listBlogs(req, res) {
  if (redirectToCanonical(req, res, { all: ['1'] })) return;
  try {
    await dbConnect();
    if (req.query.all === '1') {
      const user = await getSessionUser(req);
      if (!user) return res.status(401).json({ message: 'Not authenticated' });
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json(await Blog.find({}).sort({ order: -1 }));
    }
    // Public: published posts only, with HTML comments (the author's notes-to-self) removed.
    const blogs = await publicPosts.get('all', async () =>
      (await Blog.find({ published: { $ne: false } }).sort({ order: -1 }).lean()).map((b) => ({ ...b, content: stripComments(b.content || '') }))
    );
    // No stale copies: an unpublished post leaves the list within a minute.
    sharedCache(res, 60, { stale: false });
    return res.status(200).json(blogs);
  } catch (err) {
    console.error('List blogs error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function createBlog(req, res) {
  const { value, error } = validateBlogInput(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    await dbConnect();
    const slug = await generateUniqueSlug(value.slug);
    const top = await Blog.findOne().sort({ order: -1 }).select('order');
    const blog = await Blog.create({
      ...value,
      slug,
      order: top ? top.order + 1 : 0,
      publishedAt: value.published ? new Date() : undefined,
    });
    await refreshPostPages(res, [slug]).catch((err) => console.warn('Post page refresh failed:', err));
    return res.status(201).json(blog);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'A post with this slug already exists' });
    }
    console.error('Create blog error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

const protectedCreate = requireAuth(createBlog);

export default function handler(req, res) {
  if (req.method === 'GET') return listBlogs(req, res);
  if (req.method === 'POST') return protectedCreate(req, res);
  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).json({ message: 'Method not allowed' });
}
