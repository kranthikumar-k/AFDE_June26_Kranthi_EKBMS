const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Rating', {
  id:         { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id: { type: DataTypes.UUID, allowNull: false },
  user_id:    { type: DataTypes.UUID, allowNull: false },
  score:      { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
  feedback:   { type: DataTypes.TEXT },
}, { tableName: 'ratings', timestamps: true, underscored: true,
    indexes: [{ unique: true, fields: ['article_id','user_id'] }] });
