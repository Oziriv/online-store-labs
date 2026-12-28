import { Router } from 'express';
import userRouter from './user.router';
import categoryRouter from './category.router';
import productRouter from './product.router';
import reviewRouter from './review.router';
import orderRouter from './order.router';
import orderItemRouter from './orderItem.router';

const router = Router();

router.use('/users', userRouter);
router.use('/categories', categoryRouter);
router.use('/products', productRouter);
router.use('/reviews', reviewRouter);
router.use('/orders', orderRouter);
router.use('/order-items', orderItemRouter);

export default router;
