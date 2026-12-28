const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { HttpError } = require('../utils/controller');

const MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function getUploadDirectory() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
}

async function saveUploadedImage(file, prefix) {
  if (Array.isArray(file)) {
    throw new HttpError(400, 'Only one image can be uploaded per field');
  }
  if (!file || typeof file.mv !== 'function') {
    throw new HttpError(400, 'Image file is required');
  }
  const extension = MIME_EXTENSIONS[file.mimetype];
  if (!extension) {
    throw new HttpError(400, 'Only JPEG, PNG, WebP and GIF images are allowed');
  }
  const directory = getUploadDirectory();
  await fs.promises.mkdir(directory, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${crypto.randomUUID()}${extension}`;
  await file.mv(path.join(directory, filename));
  return `/uploads/${filename}`;
}

async function removeUploadedFile(publicPath) {
  if (
    typeof publicPath !== 'string' ||
    !publicPath.startsWith('/uploads/') ||
    publicPath.includes('..') ||
    publicPath.startsWith('/uploads/default-')
  ) {
    return;
  }
  const filePath = path.join(getUploadDirectory(), path.basename(publicPath));
  await fs.promises.rm(filePath, { force: true });
}

module.exports = { saveUploadedImage, removeUploadedFile, getUploadDirectory };
