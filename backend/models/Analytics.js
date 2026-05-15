const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Analytics', {
  id:           { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id:   { type: DataTypes.UUID },
  user_id:      { type: DataTypes.UUID },
  event_type:   { type: DataTypes.ENUM('view','search','download','share','bookmark','rating'), allowNull: false },
  search_query: { type: DataTypes.STRING(500) },
  ip_address:   { type: DataTypes.STRING(50) },
  user_agent:   { type: DataTypes.TEXT },
  duration:     { type: DataTypes.INTEGER },
  referrer:     { type: DataTypes.STRING(500) },
}, { tableName: 'analytics', timestamps: true, underscored: true });
