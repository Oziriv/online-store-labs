import { Router } from 'express';
import orderItemController from '../controllers/orderItem.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { checkRole } from '../middlewares/checkRoleMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authMiddleware, checkRole('ADMIN'));
router.get('/', asyncHandler(orderItemController.list.bind(orderItemController)));
router.get('/:id', asyncHandler(orderItemController.getById.bind(orderItemController)));
router.post('/', asyncHandler(orderItemController.create.bind(orderItemController)));
router.put('/:id', asyncHandler(orderItemController.update.bind(orderItemController)));
router.patch('/:id', asyncHandler(orderItemController.update.bind(orderItemController)));
router.delete('/:id', asyncHandler(orderItemController.remove.bind(orderItemController)));

export default router;
