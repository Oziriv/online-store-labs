import { Router } from 'express';
import reviewController from '../controllers/review.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(reviewController.list.bind(reviewController)));
router.get('/:id', asyncHandler(reviewController.getById.bind(reviewController)));
router.post(
  '/',
  authMiddleware,
  asyncHandler(reviewController.create.bind(reviewController)),
);
router.put(
  '/:id',
  authMiddleware,
  asyncHandler(reviewController.update.bind(reviewController)),
);
router.patch(
  '/:id',
  authMiddleware,
  asyncHandler(reviewController.update.bind(reviewController)),
);
router.delete(
  '/:id',
  authMiddleware,
  asyncHandler(reviewController.remove.bind(reviewController)),
);

export default router;
