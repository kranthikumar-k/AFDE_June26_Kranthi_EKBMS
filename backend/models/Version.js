const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Version', {
  id:             { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id:     { type: DataTypes.UUID, allowNull: false },
  version_number: { type: DataTypes.INTEGER, allowNull: false },
  title:          { type: DataTypes.STRING(500) },
  content:        { type: DataTypes.TEXT('long') },
  change_summary: { type: DataTypes.TEXT },
  created_by:     { type: DataTypes.UUID },
}, { tableName: 'article_versions', timestamps: true, underscored: true });
