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
        dialectOptions: {
          charset: 'utf8mb4',
          // MySQL 8.4 uses caching_sha2_password. Inside the local Docker network
          // (and for local development) retrieving the server RSA key over plain
          // TCP lets Sequelize authenticate before the password cache is warmed.
          allowPublicKeyRetrieval: true,
        },
      });
