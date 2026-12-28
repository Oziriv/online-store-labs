import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { UserRole } from '../types/auth';

export function checkRole(...roles: UserRole[]) {
  return function (req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new AppError(401, 'Пользователь не авторизован!'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'У Вас нет прав на это действие'));
      return;
    }
    next();
  };
}
