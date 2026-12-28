import { NextFunction, Request, Response } from 'express';
import jwt, { TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import userRepository from '../repositories/user.repository';
import { isUserRole } from '../types/auth';

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Пользователь не авторизован!');
    }
    const token = authHeader.slice(7).trim();
    if (!token) throw new AppError(401, 'Пользователь не авторизован!');

    const payload = jwt.verify(token, env.privateKey);
    if (typeof payload === 'string' || typeof payload.id !== 'number') {
      throw new AppError(401, 'Пользователь не авторизован!');
    }
    const user = await userRepository.findById(payload.id);
    if (!user) throw new AppError(401, 'Пользователь не авторизован!');
    if (!user.activated) {
      throw new AppError(403, 'Аккаунт не активирован. Перейдите по ссылке из письма.');
    }
    if (!isUserRole(user.role)) {
      throw new AppError(401, 'Пользователь не авторизован!');
    }
    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      next(new AppError(401, 'Срок действия токена истёк'));
    } else if (error instanceof JsonWebTokenError) {
      next(new AppError(401, 'Пользователь не авторизован!'));
    } else {
      next(error);
    }
  }
}
