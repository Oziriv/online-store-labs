import { Request } from 'express';
import { UploadedFile } from 'express-fileupload';
import { AppError } from '../errors/AppError';
import { AuthUser } from '../types/auth';

type PlainObject = Record<string, unknown>;

function validationError(messages: string | string[]): AppError {
  return new AppError(400, 'Validation failed', Array.isArray(messages) ? messages : [messages]);
}

export function asObject(value: unknown): PlainObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(400, 'Request body must be a JSON object');
  }
  return value as PlainObject;
}

export function parseId(raw: unknown): number {
  const text = String(raw ?? '');
  if (!/^\d+$/.test(text)) throw new AppError(400, 'Некорректный идентификатор');
  const id = Number(text);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'Некорректный идентификатор');
  }
  return id;
}

interface StringOptions {
  minLength?: number;
  maxLength?: number;
  trim?: boolean;
}

function parseString(
  value: unknown,
  field: string,
  { minLength = 1, maxLength = 255, trim = true }: StringOptions = {},
): string {
  if (typeof value !== 'string') throw validationError(`${field} must be a string`);
  const normalized = trim ? value.trim() : value;
  if (normalized.length < minLength) {
    throw validationError(`${field} must contain at least ${minLength} characters`);
  }
  if (normalized.length > maxLength) {
    throw validationError(`${field} must contain at most ${maxLength} characters`);
  }
  return normalized;
}

export function readRequiredString(
  data: PlainObject,
  field: string,
  options: StringOptions = {},
): string {
  return parseString(data[field], field, options);
}

export function readOptionalString(
  data: PlainObject,
  field: string,
  options: StringOptions = {},
): string | undefined {
  if (data[field] === undefined) return undefined;
  return parseString(data[field], field, options);
}

interface NumberOptions {
  min?: number;
  max?: number;
}

function parseNumber(value: unknown, field: string, { min, max }: NumberOptions = {}): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw validationError(`${field} must be a number`);
  }
  if (min !== undefined && value < min) throw validationError(`${field} must be >= ${min}`);
  if (max !== undefined && value > max) throw validationError(`${field} must be <= ${max}`);
  return value;
}

export function readRequiredNumber(
  data: PlainObject,
  field: string,
  options: NumberOptions = {},
): number {
  return parseNumber(data[field], field, options);
}

export function readOptionalNumber(
  data: PlainObject,
  field: string,
  options: NumberOptions = {},
): number | undefined {
  if (data[field] === undefined) return undefined;
  return parseNumber(data[field], field, options);
}

function parseInteger(value: unknown, field: string, options: NumberOptions = {}): number {
  const number = parseNumber(value, field, options);
  if (!Number.isSafeInteger(number)) throw validationError(`${field} must be an integer`);
  return number;
}

export function readRequiredInteger(
  data: PlainObject,
  field: string,
  options: NumberOptions = {},
): number {
  return parseInteger(data[field], field, options);
}

export function readOptionalInteger(
  data: PlainObject,
  field: string,
  options: NumberOptions = {},
): number | undefined {
  if (data[field] === undefined) return undefined;
  return parseInteger(data[field], field, options);
}

export function readOptionalNullableId(data: PlainObject, field: string): number | null | undefined {
  if (data[field] === undefined) return undefined;
  if (data[field] === null) return null;
  return parseInteger(data[field], field, { min: 1 });
}

export function readOptionalDate(data: PlainObject, field: string): Date | undefined {
  if (data[field] === undefined) return undefined;
  const raw = data[field];
  if (typeof raw !== 'string' && typeof raw !== 'number' && !(raw instanceof Date)) {
    throw validationError(`${field} must be a valid date`);
  }
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) throw validationError(`${field} must be a valid date`);
  return date;
}

export function readOptionalEnum<T extends string>(
  data: PlainObject,
  field: string,
  values: readonly T[],
): T | undefined {
  if (data[field] === undefined) return undefined;
  if (typeof data[field] !== 'string' || !values.includes(data[field] as T)) {
    throw validationError(`${field} must be one of: ${values.join(', ')}`);
  }
  return data[field] as T;
}

export function assertHasFields(data: PlainObject, fields: readonly string[]): void {
  if (!fields.some((field) => data[field] !== undefined)) {
    throw validationError(`Provide at least one field to update: ${fields.join(', ')}`);
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function assertValidEmail(email: string): void {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw validationError('email must be a valid email address');
  }
}

export function convertMultipartNumbers(
  body: unknown,
  fields: readonly string[],
  isMultipart: boolean,
): unknown {
  if (!isMultipart || !body || typeof body !== 'object' || Array.isArray(body)) return body;
  const normalized: PlainObject = { ...(body as PlainObject) };
  for (const field of fields) {
    const value = normalized[field];
    if (typeof value === 'string' && value.trim() !== '') {
      normalized[field] = Number(value);
    }
  }
  return normalized;
}

export function getSingleUploadedFile(req: Request, field: string): UploadedFile | undefined {
  const file = req.files?.[field];
  if (!file) return undefined;
  if (Array.isArray(file)) {
    throw new AppError(400, 'Only one file can be uploaded in this field');
  }
  return file;
}

export function getAuthUser(req: Request): AuthUser {
  if (!req.user) throw new AppError(401, 'Пользователь не авторизован!');
  return req.user;
}
