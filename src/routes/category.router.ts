import { Router } from 'express';
import categoryController from '../controllers/category.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { checkRole } from '../middlewares/checkRoleMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(categoryController.list.bind(categoryController)));
router.get('/:id', asyncHandler(categoryController.getById.bind(categoryController)));
router.post(
  '/',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(categoryController.create.bind(categoryController)),
);
router.put(
  '/:id',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(categoryController.update.bind(categoryController)),
);
router.patch(
  '/:id',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(categoryController.update.bind(categoryController)),
);
router.delete(
  '/:id',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(categoryController.remove.bind(categoryController)),
);

export default router;
