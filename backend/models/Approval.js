const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Approval', {
  id:          { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  article_id:  { type: DataTypes.UUID, allowNull: false },
  reviewer_id: { type: DataTypes.UUID },
  status:      { type: DataTypes.ENUM('pending','approved','rejected','revision_requested'), defaultValue: 'pending' },
  comments:    { type: DataTypes.TEXT },
  reviewed_at: { type: DataTypes.DATE },
  due_date:    { type: DataTypes.DATE },
}, { tableName: 'approvals', timestamps: true, underscored: true });
