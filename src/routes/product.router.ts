import { Router } from 'express';
import productController from '../controllers/product.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { checkRole } from '../middlewares/checkRoleMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(productController.list.bind(productController)));
router.get('/:id', asyncHandler(productController.getById.bind(productController)));
router.post(
  '/',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(productController.create.bind(productController)),
);
router.put(
  '/:id',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(productController.update.bind(productController)),
);
router.patch(
  '/:id',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(productController.update.bind(productController)),
);
router.delete(
  '/:id',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(productController.remove.bind(productController)),
);

export default router;
