import express from 'express';
import cors from 'cors';
import fileUpload from 'express-fileupload';
import { env } from './config/env';
import { sequelize } from './config/db';
import apiRouter from './routes';
import { errorMiddleware, notFoundHandler } from './middlewares/errorMiddleware';

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(
    fileUpload({
      limits: { fileSize: env.uploadMaxBytes },
      abortOnLimit: false,
      useTempFiles: false,
    }),
  );
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      index: false,
      fallthrough: true,
    }),
  );

  app.get('/health', async (_req, res) => {
    try {
      await sequelize.query('SELECT 1');
      res.json({ status: 'ok' });
    } catch (error) {
      console.error('Health check failed:', error);
      res.status(503).json({ status: 'unavailable' });
    }
  });

  app.get('/', (_req, res) => {
    res.json({
      name: 'Online Store API',
      version: '1.0.0',
      endpoints: {
        users: '/api/users',
        categories: '/api/categories',
        products: '/api/products',
        reviews: '/api/reviews',
        orders: '/api/orders',
        orderItems: '/api/order-items',
      },
    });
  });

  app.use('/api', apiRouter);
  app.use(notFoundHandler);
  app.use(errorMiddleware);
  return app;
}

const app = createApp();

export default app;
