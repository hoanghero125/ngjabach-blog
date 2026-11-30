const dbConnect = require('../../../../lib/db');
const Blog = require('../../../../lib/models/Blog');
const { isSlug } = require('../../../../lib/validate');
const { getSessionUser } = require('../../../../lib/auth');
const { stripComments } = require('../../../../lib/text');
const { redirectToCanonical, sharedCache } = require('../../../../lib/public-api');
const { postsBySlug } = require('../../../../lib/blogs');

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { slug } = req.query;
  if (!isSlug(slug)) {
    return res.status(404).json({ message: 'Blog not found' });
  }
  if (redirectToCanonical(req, res)) return;

  try {
    const blog = await postsBySlug.get(slug, async () => {
      await dbConnect();
      return Blog.findOne({ slug: { $eq: slug } }).lean();
    });
    if (!blog) return res.status(404).json({ message: 'Blog not found' });
    // Drafts are only visible to the logged-in admin (preview), and never cached.
    if (blog.published === false) {
      if (!(await getSessionUser(req))) return res.status(404).json({ message: 'Blog not found' });
      res.setHeader('Cache-Control', 'private, no-store');
    } else {
      sharedCache(res, 60, { stale: false }); // no stale copies: an unpublished post disappears within a minute
    }
    // The author's notes-to-self (HTML comments) never leave the server.
    return res.status(200).json({ ...blog, content: stripComments(blog.content || '') });
  } catch (err) {
    console.error('Get blog by slug error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}
