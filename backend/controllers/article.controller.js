const { Op } = require('sequelize');
const { Article, User, Category, Tag, Attachment, Comment, Rating, Approval, Version, Analytics } = require('../models');
const { validationResult } = require('express-validator');

// ── GET /api/articles  (list with filters) ────────────────────────────────
exports.getArticles = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 12, status, category_id, article_type,
      author_id, is_featured, sort = 'created_at', order = 'DESC',
    } = req.query;

    const where = {};
    const userRole = req.user?.role?.name;

    // Employees & anonymous only see published articles
    if (!userRole || userRole === 'employee') {
      where.status = 'published';
    } else if (status) {
      where.status = status;
    }

    if (category_id)  where.category_id  = category_id;
    if (article_type) where.article_type = article_type;
    if (author_id)    where.author_id    = author_id;
    if (is_featured !== undefined) where.is_featured = is_featured === 'true';

    const { rows: articles, count } = await Article.findAndCountAll({
      where,
      include: [
        { model: User,     as: 'author',   attributes: ['id','first_name','last_name','avatar','department'] },
        { model: Category, as: 'category', attributes: ['id','name','color','icon'] },
        { model: Tag,      as: 'tags',     attributes: ['id','name','slug','color'], through: { attributes: [] } },
      ],
      limit:  parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order:  [[sort, order.toUpperCase()]],
      distinct: true,
    });

    res.json({
      success: true,
      data: {
        articles,
        pagination: {
          total: count,
          page:  parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / parseInt(limit)),
        },
      },
    });
  } catch (err) { next(err); }
};

// ── GET /api/articles/:id ─────────────────────────────────────────────────
exports.getArticle = async (req, res, next) => {
  try {
    const article = await Article.findByPk(req.params.id, {
      include: [
        { model: User,       as: 'author',      attributes: ['id','first_name','last_name','avatar','department','designation'] },
        { model: Category,   as: 'category' },
        { model: Tag,        as: 'tags',         through: { attributes: [] } },
        { model: Attachment, as: 'attachments' },
        { model: Comment,    as: 'comments',
          include: [{ model: User, as: 'user', attributes: ['id','first_name','last_name','avatar'] }],
          where: { is_approved: true }, required: false, order: [['created_at','ASC']] },
        { model: Rating,     as: 'ratings',      attributes: ['score','feedback','user_id'] },
      ],
    });

    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });

    // Track view
    if (req.user) {
      await Analytics.create({
        article_id: article.id,
        user_id:    req.user.id,
        event_type: 'view',
        ip_address: req.ip,
        user_agent: req.headers['user-agent'],
      });
      await article.increment('view_count');
    }

    // Calculate avg rating
    const avgRating = article.ratings?.length
      ? (article.ratings.reduce((s, r) => s + r.score, 0) / article.ratings.length).toFixed(1)
      : null;

    res.json({ success: true, data: { article, avgRating } });
  } catch (err) { next(err); }
};

// ── POST /api/articles ────────────────────────────────────────────────────
exports.createArticle = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { title, summary, content, category_id, article_type, tags, is_featured, allow_comments, seo_keywords } = req.body;

    const article = await Article.create({
      title, summary, content, category_id, article_type,
      author_id: req.user.id,
      is_featured: is_featured || false,
      allow_comments: allow_comments !== false,
      seo_keywords,
      status: 'draft',
    });

    // Handle tags
    if (tags && tags.length > 0) {
      const tagInstances = await Promise.all(
        tags.map(tagName =>
          Tag.findOrCreate({ where: { name: tagName.toLowerCase().trim() } })
            .then(([tag]) => tag)
        )
      );
      await article.setTags(tagInstances);
      await Tag.increment('usage_count', { where: { id: tagInstances.map(t => t.id) } });
    }

    // Create initial version
    await Version.create({
      article_id:     article.id,
      version_number: 1,
      title:          article.title,
      content:        article.content,
      change_summary: 'Initial draft',
      created_by:     req.user.id,
    });

    const full = await Article.findByPk(article.id, {
      include: [
        { model: User,     as: 'author',   attributes: ['id','first_name','last_name'] },
        { model: Category, as: 'category' },
        { model: Tag,      as: 'tags', through: { attributes: [] } },
      ],
    });

    res.status(201).json({ success: true, message: 'Article created successfully.', data: { article: full } });
  } catch (err) { next(err); }
};

// ── PUT /api/articles/:id ─────────────────────────────────────────────────
exports.updateArticle = async (req, res, next) => {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });

    const userRole = req.user.role?.name;
    const isAuthor = article.author_id === req.user.id;
    if (!isAuthor && !['admin','reviewer'].includes(userRole))
      return res.status(403).json({ success: false, message: 'Permission denied.' });

    const { title, summary, content, category_id, article_type, tags, status, change_summary, is_featured } = req.body;

    // Save new version if content changed
    if (content && content !== article.content) {
      await Version.create({
        article_id:     article.id,
        version_number: article.version_number + 1,
        title:          title || article.title,
        content:        content,
        change_summary: change_summary || 'Content updated',
        created_by:     req.user.id,
      });
    }

    await article.update({
      ...(title        && { title }),
      ...(summary      !== undefined && { summary }),
      ...(content      && { content }),
      ...(category_id  && { category_id }),
      ...(article_type && { article_type }),
      ...(status       && { status }),
      ...(is_featured  !== undefined && { is_featured }),
      ...(content      && { version_number: article.version_number + 1 }),
      ...(status === 'published' && { published_at: new Date() }),
    });

    if (tags) {
      const tagInstances = await Promise.all(
        tags.map(t => Tag.findOrCreate({ where: { name: t.toLowerCase().trim() } }).then(([tag]) => tag))
      );
      await article.setTags(tagInstances);
    }

    const updated = await Article.findByPk(article.id, {
      include: [
        { model: User, as: 'author', attributes: ['id','first_name','last_name'] },
        { model: Category, as: 'category' },
        { model: Tag, as: 'tags', through: { attributes: [] } },
      ],
    });

    res.json({ success: true, message: 'Article updated.', data: { article: updated } });
  } catch (err) { next(err); }
};

// ── DELETE /api/articles/:id ──────────────────────────────────────────────
exports.deleteArticle = async (req, res, next) => {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });

    const isAuthor = article.author_id === req.user.id;
    const isAdmin  = req.user.role?.name === 'admin';
    if (!isAuthor && !isAdmin)
      return res.status(403).json({ success: false, message: 'Permission denied.' });

    await article.destroy();
    res.json({ success: true, message: 'Article deleted successfully.' });
  } catch (err) { next(err); }
};

// ── PATCH /api/articles/:id/submit ────────────────────────────────────────
exports.submitForReview = async (req, res, next) => {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });
    if (article.author_id !== req.user.id)
      return res.status(403).json({ success: false, message: 'Only the author can submit.' });
    if (!['draft','rejected'].includes(article.status))
      return res.status(400).json({ success: false, message: `Cannot submit article with status: ${article.status}` });

    await article.update({ status: 'pending_approval' });
    await Approval.create({ article_id: article.id, status: 'pending' });

    res.json({ success: true, message: 'Article submitted for review.', data: { article } });
  } catch (err) { next(err); }
};

// ── GET /api/articles/:id/versions ────────────────────────────────────────
exports.getVersions = async (req, res, next) => {
  try {
    const versions = await Version.findAll({
      where:  { article_id: req.params.id },
      include:[{ model: User, as: 'editor', attributes: ['id','first_name','last_name'] }],
      order:  [['version_number','DESC']],
    });
    res.json({ success: true, data: { versions } });
  } catch (err) { next(err); }
};
