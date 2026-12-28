import { Sequelize } from 'sequelize';
import { env } from './env';

export const sequelize =
  env.dbDialect === 'sqlite'
    ? new Sequelize({
        dialect: 'sqlite',
        storage: env.dbStorage,
        logging: false,
        define: { timestamps: false },
      })
    : new Sequelize(env.dbName, env.dbUser, env.dbPassword, {
        host: env.dbHost,
        port: env.dbPort,
        dialect: 'mysql',
        logging: false,
        define: { timestamps: false },
        dialectOptions: { charset: 'utf8mb4' },
      });
