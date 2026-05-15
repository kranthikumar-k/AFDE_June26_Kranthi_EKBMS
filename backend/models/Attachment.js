const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Attachment', {
  id:           { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id:   { type: DataTypes.UUID },
  file_name:    { type: DataTypes.STRING(500), allowNull: false },
  original_name:{ type: DataTypes.STRING(500) },
  file_path:    { type: DataTypes.STRING(1000), allowNull: false },
  file_size:    { type: DataTypes.BIGINT },
  file_type:    { type: DataTypes.STRING(100) },
  mime_type:    { type: DataTypes.STRING(200) },
  uploaded_by:  { type: DataTypes.UUID },
  download_count:{ type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'attachments', timestamps: true, underscored: true });
