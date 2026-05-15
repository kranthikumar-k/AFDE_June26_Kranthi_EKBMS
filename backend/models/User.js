const { DataTypes } = require('sequelize');
const bcrypt        = require('bcryptjs');
const sequelize     = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  first_name: { type: DataTypes.STRING(100), allowNull: false },
  last_name:  { type: DataTypes.STRING(100), allowNull: false },
  email: {
    type:      DataTypes.STRING(255),
    allowNull: false,
    unique:    true,
    validate:  { isEmail: true },
  },
  password:        { type: DataTypes.STRING(255), allowNull: false },
  role_id:         { type: DataTypes.INTEGER, allowNull: false, defaultValue: 4 },
  department:      { type: DataTypes.STRING(100) },
  designation:     { type: DataTypes.STRING(100) },
  phone:           { type: DataTypes.STRING(20) },
  avatar:          { type: DataTypes.STRING(500) },
  bio:             { type: DataTypes.TEXT },
  is_active:       { type: DataTypes.BOOLEAN, defaultValue: true },
  is_verified:     { type: DataTypes.BOOLEAN, defaultValue: false },
  last_login:      { type: DataTypes.DATE },
  reset_token:     { type: DataTypes.STRING(255) },
  reset_token_exp: { type: DataTypes.DATE },
  verify_token:    { type: DataTypes.STRING(255) },
  refresh_token:   { type: DataTypes.TEXT },
}, {
  tableName:  'users',
  timestamps: true,
  underscored: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) user.password = await bcrypt.hash(user.password, 12);
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) user.password = await bcrypt.hash(user.password, 12);
    },
  },
  defaultScope: {
    attributes: { exclude: ['password', 'reset_token', 'reset_token_exp', 'verify_token', 'refresh_token'] },
  },
  scopes: {
    withPassword: { attributes: {} },
    withTokens:   { attributes: {} },
  },
});

User.prototype.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

User.prototype.fullName = function () {
  return `${this.first_name} ${this.last_name}`;
};

module.exports = User;
