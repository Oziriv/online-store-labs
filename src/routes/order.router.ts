import { Router } from 'express';
import orderController from '../controllers/order.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { checkRole } from '../middlewares/checkRoleMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authMiddleware);
router.get('/', asyncHandler(orderController.list.bind(orderController)));
router.post('/', asyncHandler(orderController.create.bind(orderController)));
router.get('/:id', asyncHandler(orderController.getById.bind(orderController)));
router.put(
  '/:id',
  checkRole('ADMIN'),
  asyncHandler(orderController.update.bind(orderController)),
);
router.patch(
  '/:id',
  checkRole('ADMIN'),
  asyncHandler(orderController.update.bind(orderController)),
);
router.delete(
  '/:id',
  checkRole('ADMIN'),
  asyncHandler(orderController.remove.bind(orderController)),
);

export default router;
