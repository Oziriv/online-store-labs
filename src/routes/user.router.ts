import { Router } from 'express';
import userController from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { checkRole } from '../middlewares/checkRoleMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post(
  '/registration',
  asyncHandler(userController.registration.bind(userController)),
);
router.post('/login', asyncHandler(userController.login.bind(userController)));
router.get('/activate/:link', asyncHandler(userController.activate.bind(userController)));
router.post(
  '/forgot-password',
  asyncHandler(userController.forgotPassword.bind(userController)),
);
router.post(
  '/reset-password/:token',
  asyncHandler(userController.resetPassword.bind(userController)),
);

router.get(
  '/check',
  authMiddleware,
  checkRole('USER', 'ADMIN'),
  asyncHandler(userController.check.bind(userController)),
);
router.get(
  '/me',
  authMiddleware,
  asyncHandler(userController.me.bind(userController)),
);
router.get(
  '/',
  authMiddleware,
  checkRole('ADMIN'),
  asyncHandler(userController.list.bind(userController)),
);
router.get(
  '/:id',
  authMiddleware,
  asyncHandler(userController.getById.bind(userController)),
);
router.put(
  '/:id',
  authMiddleware,
  asyncHandler(userController.update.bind(userController)),
);
router.patch(
  '/:id',
  authMiddleware,
  asyncHandler(userController.update.bind(userController)),
);
router.put(
  '/:id/avatar',
  authMiddleware,
  asyncHandler(userController.updateAvatar.bind(userController)),
);
router.patch(
  '/:id/avatar',
  authMiddleware,
  asyncHandler(userController.updateAvatar.bind(userController)),
);
router.delete(
  '/:id',
  authMiddleware,
  asyncHandler(userController.remove.bind(userController)),
);

export default router;
