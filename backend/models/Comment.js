const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Comment', {
  id:          { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id:  { type: DataTypes.UUID, allowNull: false },
  user_id:     { type: DataTypes.UUID, allowNull: false },
  parent_id:   { type: DataTypes.UUID, defaultValue: null },
  content:     { type: DataTypes.TEXT, allowNull: false },
  is_edited:   { type: DataTypes.BOOLEAN, defaultValue: false },
  is_approved: { type: DataTypes.BOOLEAN, defaultValue: true },
  likes:       { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'comments', timestamps: true, underscored: true });
