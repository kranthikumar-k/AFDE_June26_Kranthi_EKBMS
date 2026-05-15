const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');
module.exports = sequelize.define('Tag', {
  id:   { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  slug: { type: DataTypes.STRING(120), unique: true },
  color:{ type: DataTypes.STRING(20), defaultValue: '#6B7280' },
  usage_count: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'tags', timestamps: true, underscored: true,
  hooks: {
    beforeCreate: (t) => {
      if (!t.slug) t.slug = t.name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'');
    },
  },
});
