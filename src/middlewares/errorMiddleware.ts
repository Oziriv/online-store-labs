import { NextFunction, Request, Response } from 'express';
import {
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError,
} from 'sequelize';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { AppError } from '../errors/AppError';

interface ErrorLike {
  name?: string;
  message?: string;
  statusCode?: number;
  status?: number;
  type?: string;
  errors?: Array<{ message?: string }>;
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
}

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      message: error.message,
      ...(error.details ? { errors: error.details } : {}),
    });
    return;
  }
  if (error instanceof UniqueConstraintError) {
    res.status(409).json({
      message: 'Запись с таким уникальным значением уже существует',
      errors: error.errors.map((item) => item.message),
    });
    return;
  }
  if (error instanceof ForeignKeyConstraintError) {
    res.status(409).json({
      message: 'Связанная запись не найдена или всё ещё используется',
    });
    return;
  }
  if (error instanceof ValidationError) {
    res.status(400).json({
      message: 'Validation failed',
      errors: error.errors.map((item) => item.message),
    });
    return;
  }
  if (error instanceof TokenExpiredError) {
    res.status(401).json({ message: 'Срок действия токена истёк' });
    return;
  }
  if (error instanceof JsonWebTokenError) {
    res.status(401).json({ message: 'Пользователь не авторизован!' });
    return;
  }

  const err = (error ?? {}) as ErrorLike;
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Malformed JSON body' });
    return;
  }
  if (err.type === 'entity.too.large') {
    res.status(413).json({ message: 'Request body is too large' });
    return;
  }
  const bodyParserStatus = err.status ?? err.statusCode;
  if (bodyParserStatus === 400) {
    res.status(400).json({ message: 'Bad request' });
    return;
  }
  if (bodyParserStatus === 413) {
    res.status(413).json({ message: 'Request body is too large' });
    return;
  }

  console.error(error);
  res.status(500).json({ message: 'Internal server error' });
}
