const sequelize = require('../config/database');

// ── Import all models ─────────────────────────────────────────────────────
const User       = require('./User');
const Role       = require('./Role');
const Article    = require('./Article');
const Category   = require('./Category');
const Tag        = require('./Tag');
const ArticleTag = require('./ArticleTag');
const Attachment = require('./Attachment');
const Comment    = require('./Comment');
const Rating     = require('./Rating');
const Bookmark   = require('./Bookmark');
const Approval   = require('./Approval');
const Version    = require('./Version');
const Analytics  = require('./Analytics');

// ── Associations ──────────────────────────────────────────────────────────

// Role ↔ User
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

// User ↔ Article
User.hasMany(Article, { foreignKey: 'author_id', as: 'articles' });
Article.belongsTo(User, { foreignKey: 'author_id', as: 'author' });

// Category ↔ Article
Category.hasMany(Article, { foreignKey: 'category_id', as: 'articles' });
Article.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

// Self-referential: Category parent/child
Category.hasMany(Category, { foreignKey: 'parent_id', as: 'children' });
Category.belongsTo(Category, { foreignKey: 'parent_id', as: 'parent' });

// Article ↔ Tag  (many-to-many through ArticleTag)
Article.belongsToMany(Tag, { through: ArticleTag, foreignKey: 'article_id', as: 'tags' });
Tag.belongsToMany(Article, { through: ArticleTag, foreignKey: 'tag_id', as: 'articles' });

// Article ↔ Attachment
Article.hasMany(Attachment, { foreignKey: 'article_id', as: 'attachments', onDelete: 'CASCADE' });
Attachment.belongsTo(Article, { foreignKey: 'article_id', as: 'article' });
User.hasMany(Attachment, { foreignKey: 'uploaded_by', as: 'attachments' });
Attachment.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploader' });

// Article ↔ Comment
Article.hasMany(Comment, { foreignKey: 'article_id', as: 'comments', onDelete: 'CASCADE' });
Comment.belongsTo(Article, { foreignKey: 'article_id', as: 'article' });
User.hasMany(Comment, { foreignKey: 'user_id', as: 'comments' });
Comment.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Article ↔ Rating
Article.hasMany(Rating, { foreignKey: 'article_id', as: 'ratings', onDelete: 'CASCADE' });
Rating.belongsTo(Article, { foreignKey: 'article_id', as: 'article' });
User.hasMany(Rating, { foreignKey: 'user_id', as: 'ratings' });
Rating.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Article ↔ Bookmark
Article.hasMany(Bookmark, { foreignKey: 'article_id', as: 'bookmarks', onDelete: 'CASCADE' });
Bookmark.belongsTo(Article, { foreignKey: 'article_id' });
User.hasMany(Bookmark, { foreignKey: 'user_id', as: 'bookmarks' });
Bookmark.belongsTo(User, { foreignKey: 'user_id' });

// Article ↔ Approval
Article.hasMany(Approval, { foreignKey: 'article_id', as: 'approvals', onDelete: 'CASCADE' });
Approval.belongsTo(Article, { foreignKey: 'article_id', as: 'article' });
User.hasMany(Approval, { foreignKey: 'reviewer_id', as: 'reviews' });
Approval.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });

// Article ↔ Version
Article.hasMany(Version, { foreignKey: 'article_id', as: 'versions', onDelete: 'CASCADE' });
Version.belongsTo(Article, { foreignKey: 'article_id', as: 'article' });
User.hasMany(Version, { foreignKey: 'created_by', as: 'versions' });
Version.belongsTo(User, { foreignKey: 'created_by', as: 'editor' });

// Article ↔ Analytics
Article.hasMany(Analytics, { foreignKey: 'article_id', as: 'analytics', onDelete: 'CASCADE' });
Analytics.belongsTo(Article, { foreignKey: 'article_id', as: 'article' });
User.hasMany(Analytics, { foreignKey: 'user_id', as: 'analyticsLogs' });
Analytics.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  User, Role, Article, Category, Tag, ArticleTag,
  Attachment, Comment, Rating, Bookmark,
  Approval, Version, Analytics,
};
