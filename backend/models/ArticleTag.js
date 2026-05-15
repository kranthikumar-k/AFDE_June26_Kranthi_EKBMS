const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('ArticleTag', {
  article_id: { type: DataTypes.UUID, primaryKey: true },
  tag_id:     { type: DataTypes.INTEGER, primaryKey: true },
}, { tableName: 'article_tags', timestamps: false });
