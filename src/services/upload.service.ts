import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { UploadedFile } from 'express-fileupload';
import { env } from '../config/env';
import { AppError } from '../errors/AppError';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function hasExpectedSignature(file: UploadedFile, mimetype: string): boolean {
  const data = file.data;
  if (!Buffer.isBuffer(data) || data.length < 12) return false;

  switch (mimetype) {
    case 'image/jpeg':
      return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    case 'image/png':
      return data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/gif':
      return ['GIF87a', 'GIF89a'].includes(data.subarray(0, 6).toString('ascii'));
    case 'image/webp':
      return (
        data.subarray(0, 4).toString('ascii') === 'RIFF' &&
        data.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    default:
      return false;
  }
}

class UploadService {
  get directory(): string {
    return env.uploadDir;
  }

  async ensureDirectory(): Promise<void> {
    await fs.promises.mkdir(env.uploadDir, { recursive: true });
  }

  async saveImage(file: UploadedFile, prefix: string): Promise<string> {
    if (file.truncated || file.size > env.uploadMaxBytes) {
      throw new AppError(413, 'Размер файла не должен превышать 5 МБ');
    }

    const mimetype = file.mimetype.toLowerCase();
    const extension = MIME_EXTENSIONS[mimetype];
    if (!extension) {
      throw new AppError(400, 'Only JPEG, PNG, WebP and GIF images are allowed');
    }
    if (!hasExpectedSignature(file, mimetype)) {
      throw new AppError(400, 'Файл не является корректным изображением JPEG, PNG, WebP или GIF');
    }

    await this.ensureDirectory();
    const filename = `${prefix}-${Date.now()}-${crypto.randomUUID()}${extension}`;
    try {
      await file.mv(path.join(env.uploadDir, filename));
    } catch (error) {
      console.error('Failed to save uploaded file:', error);
      throw new AppError(500, 'Не удалось сохранить загруженный файл');
    }
    return `/uploads/${filename}`;
  }

  async removeImage(publicPath: string): Promise<void> {
    if (
      !publicPath.startsWith('/uploads/') ||
      publicPath.includes('..') ||
      publicPath.startsWith('/uploads/default-')
    ) {
      return;
    }
    const filename = path.basename(publicPath);
    await fs.promises.rm(path.join(env.uploadDir, filename), { force: true });
  }
}

export default new UploadService();
