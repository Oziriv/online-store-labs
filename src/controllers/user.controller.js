const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { HttpError, parseId, validateInput } = require('../utils/controller');
const { saveUploadedImage, removeUploadedFile } = require('../services/upload.service');
const MailService = require('../services/mail.service');

function sanitizeUser(user) {
  const plain = user.get ? user.get({ plain: true }) : { ...user };
  delete plain.password;
  delete plain.activationLink;
  delete plain.resetToken;
  return plain;
}

function getAppUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  const host = !process.env.HOST || process.env.HOST === '0.0.0.0' ? 'localhost' : process.env.HOST;
  return `http://${host}:${Number(process.env.PORT) || 3000}`;
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.PRIVATEKEY || 'dev-only-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '10h' },
  );
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function assertEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Validation failed', ['email must be a valid email address']);
  }
}

class UserController {
  async list(_req, res, next) {
    try {
      const users = await User.findAll({ order: [['id', 'ASC']] });
      res.json(users.map(sanitizeUser));
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id);
      if (!user) throw new HttpError(404, 'User not found');
      res.json(sanitizeUser(user));
    } catch (error) {
      next(error);
    }
  }

  async register(req, res, next) {
    let savedAvatar;
    try {
      const data = validateInput(req.body, {
        email: { type: 'string', required: true, maxLength: 255 },
        password: { type: 'string', required: true, maxLength: 72 },
        first_name: { type: 'string', required: true, maxLength: 100 },
        last_name: { type: 'string', required: true, maxLength: 100 },
      });
      data.email = normalizeEmail(data.email);
      assertEmail(data.email);
      if (data.password.length < 8) {
        throw new HttpError(400, 'Validation failed', ['password must be at least 8 characters']);
      }
      if (await User.findOne({ where: { email: data.email } })) {
        throw new HttpError(409, 'Пользователь с таким Email уже зарегистрирован');
      }

      const avatarFile = req.files?.avatar;
      if (avatarFile) savedAvatar = await saveUploadedImage(avatarFile, 'avatar');
      const activationLink = crypto.randomUUID();
      const user = await User.create({
        ...data,
        email: data.email,
        password: await bcrypt.hash(data.password, 10),
        avatar: savedAvatar || '/uploads/default-avatar.svg',
        activationLink,
        activated: false,
      });
      savedAvatar = undefined;

      const activationUrl = `${getAppUrl()}/api/users/activate/${activationLink}`;
      try {
        await MailService.sendActivationLink(user.email, activationUrl);
      } catch (mailError) {
        console.error('Failed to send activation email:', mailError.message);
      }

      const body = {
        message: 'Регистрация выполнена. Проверьте почту и активируйте аккаунт.',
        token: generateToken(user),
        user: sanitizeUser(user),
      };
      if (process.env.NODE_ENV !== 'production' && !MailService.usesSmtp) {
        body.activationUrl = activationUrl;
      }
      res.status(201).json(body);
    } catch (error) {
      if (savedAvatar) await removeUploadedFile(savedAvatar);
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        throw new HttpError(400, 'Не корректно указаны email или пароль!');
      }
      const user = await User.findOne({ where: { email: normalizeEmail(email) } });
      if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new HttpError(401, 'Неверный email или пароль');
      }
      if (!user.activated) {
        throw new HttpError(403, 'Аккаунт не активирован. Перейдите по ссылке из письма.');
      }
      res.json({ token: generateToken(user), user: sanitizeUser(user) });
    } catch (error) {
      next(error);
    }
  }

  async activate(req, res, next) {
    try {
      const link = String(req.params.link || '');
      const user = await User.findOne({ where: { activationLink: link } });
      if (!user) throw new HttpError(400, 'Некорректная ссылка активации');
      if (!user.activated) await user.update({ activated: true });
      res.json({ message: 'Аккаунт успешно активирован', user: sanitizeUser(user) });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id);
      if (!user) throw new HttpError(404, 'User not found');
      if (req.user.id !== user.id) throw new HttpError(403, 'Можно изменять только свой профиль');
      const data = validateInput(
        req.body,
        {
          email: { type: 'string', maxLength: 255 },
          first_name: { type: 'string', maxLength: 100 },
          last_name: { type: 'string', maxLength: 100 },
          password: { type: 'string', maxLength: 72 },
        },
        { partial: true },
      );
      if (data.email) {
        data.email = normalizeEmail(data.email);
        assertEmail(data.email);
      }
      if (data.password) {
        if (data.password.length < 8) {
          throw new HttpError(400, 'Validation failed', ['password must be at least 8 characters']);
        }
        data.password = await bcrypt.hash(data.password, 10);
      }
      await user.update(data);
      res.json(sanitizeUser(user));
    } catch (error) {
      next(error);
    }
  }

  async updateAvatar(req, res, next) {
    let savedAvatar;
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id);
      if (!user) throw new HttpError(404, 'User not found');
      if (req.user.id !== user.id) throw new HttpError(403, 'Можно изменять только свой профиль');
      if (!req.files?.avatar) throw new HttpError(400, 'Прикрепите файл в поле avatar');
      savedAvatar = await saveUploadedImage(req.files.avatar, 'avatar');
      const previousAvatar = user.avatar;
      await user.update({ avatar: savedAvatar });
      savedAvatar = undefined;
      await removeUploadedFile(previousAvatar);
      res.json(sanitizeUser(user));
    } catch (error) {
      if (savedAvatar) await removeUploadedFile(savedAvatar);
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id);
      if (!user) throw new HttpError(404, 'User not found');
      if (req.user.id !== user.id) throw new HttpError(403, 'Можно удалить только свой профиль');
      await user.destroy();
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
module.exports.sanitizeUser = sanitizeUser;
