const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Bookmark', {
  id:         { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id: { type: DataTypes.UUID, allowNull: false },
  user_id:    { type: DataTypes.UUID, allowNull: false },
  note:       { type: DataTypes.TEXT },
}, { tableName: 'bookmarks', timestamps: true, underscored: true,
    indexes: [{ unique: true, fields: ['article_id','user_id'] }] });
