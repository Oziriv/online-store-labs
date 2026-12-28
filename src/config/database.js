require('dotenv').config();

const { Sequelize } = require('sequelize');

const dialect = process.env.DB_DIALECT || 'mysql';
const commonOptions = {
  logging: false,
  define: {
    timestamps: false,
    freezeTableName: true,
  },
};

const sequelize =
  dialect === 'sqlite'
    ? new Sequelize({
        dialect: 'sqlite',
        storage: process.env.DB_STORAGE || ':memory:',
        ...commonOptions,
      })
    : new Sequelize(
        process.env.DB_NAME || 'online_store',
        process.env.DB_USER || 'online_store',
        process.env.DB_PASSWORD || 'online_store',
        {
          host: process.env.DB_HOST || '127.0.0.1',
          port: Number(process.env.DB_PORT) || 3306,
          dialect: 'mysql',
          ...commonOptions,
        },
      );

module.exports = { sequelize, dialect };
