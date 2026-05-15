const { Op, fn, col, literal } = require('sequelize');
const { Article, User, Category, Tag, Approval, Comment, Rating, Attachment, Analytics, sequelize } = require('../models');

// ══════════════════════════════════════════════════════
// SEARCH CONTROLLER
// ══════════════════════════════════════════════════════
exports.search = async (req, res, next) => {
  try {
    const { q, category_id, tag, article_type, author_id, sort = 'relevance', page = 1, limit = 10 } = req.query;
    if (!q || q.trim().length < 2)
      return res.status(400).json({ success: false, message: 'Search query must be at least 2 characters.' });

    const searchTerm = q.trim();
    const where = {
      status: 'published',
      [Op.or]: [
        { title:       { [Op.like]: `%${searchTerm}%` } },
        { content:     { [Op.like]: `%${searchTerm}%` } },
        { summary:     { [Op.like]: `%${searchTerm}%` } },
        { seo_keywords:{ [Op.like]: `%${searchTerm}%` } },
      ],
    };

    if (category_id)  where.category_id  = category_id;
    if (article_type) where.article_type = article_type;
    if (author_id)    where.author_id    = author_id;

    const order = sort === 'popular'  ? [['view_count','DESC']]
                : sort === 'newest'   ? [['created_at','DESC']]
                : sort === 'rated'    ? [['helpful_count','DESC']]
                : [['view_count','DESC']]; // relevance fallback

    const include = [
      { model: User,     as: 'author',   attributes: ['id','first_name','last_name','avatar'] },
      { model: Category, as: 'category', attributes: ['id','name','color'] },
      { model: Tag,      as: 'tags', through: { attributes: [] },
        ...(tag ? { where: { slug: tag } } : {}) },
    ];

    const { rows: articles, count } = await Article.findAndCountAll({
      where, include, order,
      limit:  parseInt(limit),
      offset: (parseInt(page)-1)*parseInt(limit),
      distinct: true,
    });

    // Log search analytics
    if (req.user) {
      Analytics.create({ user_id: req.user.id, event_type: 'search', search_query: searchTerm, ip_address: req.ip }).catch(()=>{});
    }

    res.json({
      success: true,
      data: {
        articles,
        query: searchTerm,
        pagination: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count/parseInt(limit)) },
      },
    });
  } catch (err) { next(err); }
};

exports.suggestions = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ success: true, data: { suggestions: [] } });

    const articles = await Article.findAll({
      where: { status: 'published', title: { [Op.like]: `%${q}%` } },
      attributes: ['id','title','article_type'],
      limit: 8,
    });
    const tags = await Tag.findAll({
      where: { name: { [Op.like]: `%${q}%` } },
      attributes: ['id','name','slug'],
      limit: 5,
    });
    res.json({ success: true, data: { suggestions: { articles, tags } } });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════
// APPROVAL CONTROLLER
// ══════════════════════════════════════════════════════
exports.getPendingApprovals = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const { rows: approvals, count } = await Approval.findAndCountAll({
      where:   { status: 'pending' },
      include: [{
        model: Article, as: 'article',
        include: [{ model: User, as: 'author', attributes: ['id','first_name','last_name','email','department'] }],
      }],
      order:  [['created_at','ASC']],
      limit:  parseInt(limit),
      offset: (parseInt(page)-1)*parseInt(limit),
    });
    res.json({ success: true, data: { approvals, pagination: { total: count, page: parseInt(page), pages: Math.ceil(count/parseInt(limit)) } } });
  } catch (err) { next(err); }
};

exports.reviewArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, comments } = req.body; // action: 'approve' | 'reject' | 'revision'

    const approval = await Approval.findOne({ where: { article_id: id, status: 'pending' } });
    if (!approval) return res.status(404).json({ success: false, message: 'No pending approval found.' });

    const article = await Article.findByPk(id);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });

    const statusMap = { approve: 'approved', reject: 'rejected', revision: 'revision_requested' };
    const articleStatusMap = { approve: 'approved', reject: 'rejected', revision: 'draft' };

    await approval.update({ status: statusMap[action], reviewer_id: req.user.id, comments, reviewed_at: new Date() });
    await article.update({
      status: articleStatusMap[action],
      ...(action === 'approve' && { published_at: new Date() }),
      ...(action === 'reject'  && { rejection_reason: comments }),
    });

    res.json({ success: true, message: `Article ${action}d successfully.`, data: { approval } });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════
// CATEGORY CONTROLLER
// ══════════════════════════════════════════════════════
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where:   { is_active: true, parent_id: null },
      include: [{
        model: Category, as: 'children',
        where: { is_active: true }, required: false,
      }],
      order: [['sort_order','ASC'], ['name','ASC']],
    });
    res.json({ success: true, data: { categories } });
  } catch (err) { next(err); }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, color, parent_id, sort_order } = req.body;
    const category = await Category.create({ name, description, icon, color, parent_id, sort_order });
    res.status(201).json({ success: true, message: 'Category created.', data: { category } });
  } catch (err) { next(err); }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    await category.update(req.body);
    res.json({ success: true, message: 'Category updated.', data: { category } });
  } catch (err) { next(err); }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    const articleCount = await Article.count({ where: { category_id: category.id } });
    if (articleCount > 0)
      return res.status(400).json({ success: false, message: `Cannot delete: ${articleCount} articles use this category.` });
    await category.destroy();
    res.json({ success: true, message: 'Category deleted.' });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════
// ANALYTICS CONTROLLER
// ══════════════════════════════════════════════════════
exports.getTopArticles = async (req, res, next) => {
  try {
    const { limit = 10, period = '30' } = req.query;
    const since = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);
    const articles = await Article.findAll({
      where:      { status: 'published', updated_at: { [Op.gte]: since } },
      order:      [['view_count','DESC']],
      limit:      parseInt(limit),
      attributes: ['id','title','view_count','helpful_count','article_type','created_at'],
      include:    [{ model: Category, as: 'category', attributes: ['name','color'] }],
    });
    res.json({ success: true, data: { articles } });
  } catch (err) { next(err); }
};

exports.getSearchTrends = async (req, res, next) => {
  try {
    const trends = await Analytics.findAll({
      where:      { event_type: 'search', search_query: { [Op.ne]: null } },
      attributes: ['search_query', [fn('COUNT','*'), 'count']],
      group:      ['search_query'],
      order:      [[literal('count'),'DESC']],
      limit:      20,
      raw:        true,
    });
    res.json({ success: true, data: { trends } });
  } catch (err) { next(err); }
};

// ══════════════════════════════════════════════════════
// DASHBOARD CONTROLLER
// ══════════════════════════════════════════════════════
exports.getDashboard = async (req, res, next) => {
  try {
    const userRole = req.user.role?.name;

    const [
      totalArticles, publishedArticles, draftArticles, pendingArticles,
      totalUsers, totalCategories, totalTags, recentArticles, topArticles, pendingCount,
    ] = await Promise.all([
      Article.count(),
      Article.count({ where: { status: 'published' } }),
      Article.count({ where: { status: 'draft' } }),
      Article.count({ where: { status: 'pending_approval' } }),
      User.count({ where: { is_active: true } }),
      Category.count(),
      Tag.count(),
      Article.findAll({
        order: [['created_at','DESC']], limit: 5,
        include: [{ model: User, as: 'author', attributes: ['id','first_name','last_name'] }],
        attributes: ['id','title','status','article_type','created_at','view_count'],
      }),
      Article.findAll({
        where: { status: 'published' }, order: [['view_count','DESC']], limit: 5,
        attributes: ['id','title','view_count','helpful_count'],
      }),
      Approval.count({ where: { status: 'pending' } }),
    ]);

    res.json({
      success: true,
      data: {
        stats: { totalArticles, publishedArticles, draftArticles, pendingArticles, totalUsers, totalCategories, totalTags, pendingApprovals: pendingCount },
        recentArticles,
        topArticles,
      },
    });
  } catch (err) { next(err); }
};
