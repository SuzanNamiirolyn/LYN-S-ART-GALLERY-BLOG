const express = require('express');
const router = express.Router();
const BlogPost = require('../models/BlogPost');
const { body, validationResult } = require('express-validator');

// Get all published blog posts
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const category = req.query.category;

    const query = { status: 'published' };
    if (category) query.category = category;

    const posts = await BlogPost.find(query)
      .populate('author', 'name')
      .sort({ publishedAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit)
      .select('title slug excerpt featuredImage category tags publishedAt readingTime');

    const total = await BlogPost.countDocuments(query);

    res.json({
      success: true,
      data: posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get single blog post by slug
router.get('/:slug', async (req, res) => {
  try {
    const post = await BlogPost.findOne({
      slug: req.params.slug,
      status: 'published'
    })
    .populate('author', 'name');

    if (!post) {
      return res.status(404).json({ success: false, message: 'Blog post not found' });
    }

    res.json({ success: true, data: post });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create new blog post (admin only - would need auth middleware)
router.post('/', [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('content').trim().isLength({ min: 1 }),
  body('category').isIn(['art-news', 'artist-spotlight', 'techniques', 'exhibitions', 'behind-scenes'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const postData = {
      ...req.body,
      author: req.user?.id || req.body.author, // Would need auth middleware
      publishedAt: req.body.status === 'published' ? new Date() : null
    };

    const post = new BlogPost(postData);
    await post.save();

    res.status(201).json({ success: true, data: post });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;