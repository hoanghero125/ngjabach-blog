const dbConnect = require('../../../lib/db');
const Blog = require('../../../lib/models/Blog');
const { requireAuth } = require('../../../lib/auth');
const { isObjectId, validateBlogInput } = require('../../../lib/validate');
const { generateUniqueSlug, writeOrder, refreshPostPages } = require('../../../lib/blogs');

async function getBlog(req, res, id) {
  try {
    await dbConnect();
    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).json({ message: 'Blog not found' });
    return res.status(200).json(blog);
  } catch (err) {
    console.error('Get blog error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function updateBlog(req, res) {
  const { id } = req.query;
  if (!isObjectId(id)) return res.status(400).json({ message: 'Invalid blog ID' });
  const { value, error } = validateBlogInput(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    await dbConnect();
    const slug = await generateUniqueSlug(value.slug, id);
    // $eq makes the id a plain value, never a query operator.
    const existing = await Blog.findOne({ _id: { $eq: id } }).select('publishedAt slug');
    if (!existing) return res.status(404).json({ message: 'Blog not found' });
    const update = {
      title: value.title,
      slug,
      content: value.content,
      tags: value.tags,
      category: value.category,
      published: value.published,
    };
    // First time this post goes public: stamp its publication date.
    if (value.published && !existing.publishedAt) update.publishedAt = new Date();
    const blog = await Blog.findOneAndUpdate({ _id: { $eq: id } }, update, { new: true, runValidators: true });
    if (!blog) return res.status(404).json({ message: 'Blog not found' });
    await refreshPostPages(res, [existing.slug, blog.slug]).catch((err) => console.warn('Post page refresh failed:', err));
    return res.status(200).json(blog);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'A post with this slug already exists' });
    }
    console.error('Update blog error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function deleteBlog(req, res) {
  const { id } = req.query;
  if (!isObjectId(id)) return res.status(400).json({ message: 'Invalid blog ID' });
  try {
    await dbConnect();
    const gone = await Blog.findOne({ _id: { $eq: id } }).select('slug');
    const result = await Blog.deleteOne({ _id: { $eq: id } });
    if (result.deletedCount === 0) return res.status(404).json({ message: 'Blog not found' });

    // Close the gap left in the ordering.
    const remaining = await Blog.find().sort({ order: -1 }).select('_id');
    await writeOrder(remaining.map((b) => b._id));
    await refreshPostPages(res, [gone?.slug]).catch((err) => console.warn('Post page refresh failed:', err));
    return res.status(200).json({ message: 'Blog deleted' });
  } catch (err) {
    console.error('Delete blog error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// Reading a single post by id is only used by the editor (and would expose drafts).
const protectedGet = requireAuth((req, res) => getBlog(req, res, req.query.id));
const protectedUpdate = requireAuth(updateBlog);
const protectedDelete = requireAuth(deleteBlog);

export default function handler(req, res) {
  const { id } = req.query;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: 'Invalid blog ID' });
  }
  switch (req.method) {
    case 'GET':
      return protectedGet(req, res);
    case 'PUT':
      return protectedUpdate(req, res);
    case 'DELETE':
      return protectedDelete(req, res);
    default:
      res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
      return res.status(405).json({ message: 'Method not allowed' });
  }
}
