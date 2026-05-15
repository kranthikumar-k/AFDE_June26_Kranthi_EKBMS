const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');

const Article = sequelize.define('Article', {
  id: {
    type:         DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey:   true,
  },
  title:       { type: DataTypes.STRING(500), allowNull: false },
  slug: {
    type:   DataTypes.STRING(600),
    unique: true,
  },
  summary:     { type: DataTypes.TEXT },
  content:     { type: DataTypes.TEXT('long'), allowNull: false },
  category_id: { type: DataTypes.INTEGER },
  author_id:   { type: DataTypes.UUID, allowNull: false },
  status: {
    type:         DataTypes.ENUM('draft','pending_approval','approved','rejected','published','archived'),
    defaultValue: 'draft',
  },
  article_type: {
    type:         DataTypes.ENUM('technical','faq','hr_policy','sop','training','onboarding','product_manual','troubleshooting','internal_process','general'),
    defaultValue: 'general',
  },
  view_count:       { type: DataTypes.INTEGER, defaultValue: 0 },
  helpful_count:    { type: DataTypes.INTEGER, defaultValue: 0 },
  not_helpful_count:{ type: DataTypes.INTEGER, defaultValue: 0 },
  is_featured:      { type: DataTypes.BOOLEAN, defaultValue: false },
  is_pinned:        { type: DataTypes.BOOLEAN, defaultValue: false },
  allow_comments:   { type: DataTypes.BOOLEAN, defaultValue: true },
  version_number:   { type: DataTypes.INTEGER, defaultValue: 1 },
  published_at:     { type: DataTypes.DATE },
  archived_at:      { type: DataTypes.DATE },
  rejection_reason: { type: DataTypes.TEXT },
  seo_keywords:     { type: DataTypes.STRING(500) },
  reading_time:     { type: DataTypes.INTEGER },  // estimated minutes
}, {
  tableName:   'articles',
  timestamps:  true,
  underscored: true,
  hooks: {
    beforeCreate: (article) => {
      if (!article.slug && article.title) {
        article.slug = article.title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .substring(0, 580)
          + '-' + Date.now();
      }
      if (article.content) {
        const words = article.content.replace(/<[^>]*>/g, '').split(/\s+/).length;
        article.reading_time = Math.ceil(words / 200);
      }
    },
  },
});

module.exports = Article;
