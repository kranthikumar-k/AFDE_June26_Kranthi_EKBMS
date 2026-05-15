const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');

module.exports = sequelize.define('Category', {
  id:          { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name:        { type: DataTypes.STRING(200), allowNull: false },
  slug:        { type: DataTypes.STRING(250), unique: true },
  description: { type: DataTypes.TEXT },
  icon:        { type: DataTypes.STRING(100) },
  color:       { type: DataTypes.STRING(20), defaultValue: '#2E75B6' },
  parent_id:   { type: DataTypes.INTEGER, defaultValue: null },
  sort_order:  { type: DataTypes.INTEGER, defaultValue: 0 },
  is_active:   { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'categories', timestamps: true, underscored: true,
  hooks: {
    beforeCreate: (cat) => {
      if (!cat.slug && cat.name)
        cat.slug = cat.name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'');
    },
  },
});
