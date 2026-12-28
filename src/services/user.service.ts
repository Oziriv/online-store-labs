import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { UploadedFile } from 'express-fileupload';
import { env } from '../config/env';
import { UserDto } from '../dto/user.dto';
import { AppError } from '../errors/AppError';
import { User, UserAttributes } from '../models';
import userRepository from '../repositories/user.repository';
import { AuthUser } from '../types/auth';
import {
  assertHasFields,
  assertValidEmail,
  asObject,
  normalizeEmail,
  readOptionalString,
  readRequiredString,
} from '../utils/validation';
import mailService from './mail.service';
import uploadService from './upload.service';

export interface AuthResponse {
  message?: string;
  token: string;
  user: UserDto;
  activationUrl?: string;
}

class UserService {
  private generateToken(user: User): string {
    const options: SignOptions = {
      expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, env.privateKey, options);
  }

  private generateResetToken(user: User): string {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      env.resetPasswordKey,
      { expiresIn: '1h' },
    );
  }

  private assertCanManageProfile(actor: AuthUser, targetUserId: number): void {
    if (actor.id !== targetUserId && actor.role !== 'ADMIN') {
      throw new AppError(403, 'Можно изменять только свой профиль');
    }
  }

  async registration(payload: unknown, avatarFile?: UploadedFile): Promise<AuthResponse> {
    const data = asObject(payload);
    const email = normalizeEmail(readRequiredString(data, 'email', { maxLength: 255 }));
    assertValidEmail(email);
    const password = readRequiredString(data, 'password', {
      minLength: 8,
      maxLength: 72,
      trim: false,
    });
    const first_name = readRequiredString(data, 'first_name', { maxLength: 100 });
    const last_name = readRequiredString(data, 'last_name', { maxLength: 100 });

    if (await userRepository.findByEmail(email)) {
      throw new AppError(409, 'Пользователь с таким Email уже зарегистрирован');
    }

    let savedAvatar: string | undefined;
    let user: User;
    try {
      if (avatarFile) savedAvatar = await uploadService.saveImage(avatarFile, 'avatar');
      user = await userRepository.create({
        email,
        password: await bcrypt.hash(password, 10),
        first_name,
        last_name,
        avatar: savedAvatar ?? '/uploads/default-avatar.svg',
        activationLink: crypto.randomUUID(),
        activated: false,
        role: 'USER',
      });
    } catch (error) {
      if (savedAvatar) await uploadService.removeImage(savedAvatar);
      throw error;
    }

    const activationUrl = `${env.appUrl}/api/users/activate/${user.activationLink}`;
    try {
      await mailService.sendActivationLink(user.email, activationUrl);
    } catch (error) {
      // The account is already created; an SMTP outage must not turn it into a 500 response.
      console.error('Failed to send activation email:', (error as Error).message);
    }

    const result: AuthResponse = {
      message: 'Регистрация выполнена. Проверьте почту и активируйте аккаунт.',
      token: this.generateToken(user),
      user: new UserDto(user),
    };
    if (!env.isProduction && !mailService.usesSmtp) {
      result.activationUrl = activationUrl;
    }
    return result;
  }

  async login(payload: unknown): Promise<{ token: string; user: UserDto }> {
    const data = asObject(payload);
    const email = normalizeEmail(readRequiredString(data, 'email', { maxLength: 255 }));
    const password = readRequiredString(data, 'password', {
      minLength: 1,
      maxLength: 72,
      trim: false,
    });

    const user = await userRepository.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError(401, 'Неверный email или пароль');
    }
    if (!user.activated) {
      throw new AppError(403, 'Аккаунт не активирован. Перейдите по ссылке из письма.');
    }
    return { token: this.generateToken(user), user: new UserDto(user) };
  }

  async activate(link: string): Promise<{ message: string; user: UserDto }> {
    if (!link) throw new AppError(400, 'Некорректная ссылка активации');
    const user = await userRepository.findByActivationLink(link);
    if (!user) throw new AppError(400, 'Некорректная ссылка активации');
    if (!user.activated) await userRepository.update(user, { activated: true });
    return { message: 'Аккаунт успешно активирован', user: new UserDto(user) };
  }

  async forgotPassword(payload: unknown): Promise<{ message: string; resetUrl?: string }> {
    const data = asObject(payload);
    const email = normalizeEmail(readRequiredString(data, 'email', { maxLength: 255 }));
    const user = await userRepository.findByEmail(email);
    if (!user) throw new AppError(404, 'Пользователь с таким email не зарегистрирован');

    const resetToken = this.generateResetToken(user);
    await userRepository.update(user, { resetToken });

    const resetUrl = `${env.appUrl}/api/users/reset-password/${resetToken}`;
    try {
      await mailService.sendPasswordRecoveryLink(user.email, resetUrl);
    } catch (error) {
      console.error('Failed to send password recovery email:', (error as Error).message);
    }

    const result: { message: string; resetUrl?: string } = {
      message: 'Ссылка на восстановление пароля отправлена на Ваш email',
    };
    if (!env.isProduction && !mailService.usesSmtp) result.resetUrl = resetUrl;
    return result;
  }

  async resetPassword(token: string, payload: unknown): Promise<{ message: string }> {
    const data = asObject(payload);
    const password = readRequiredString(data, 'password', {
      minLength: 8,
      maxLength: 72,
      trim: false,
    });

    let decoded: JwtPayload & { id?: unknown };
    try {
      decoded = jwt.verify(token, env.resetPasswordKey) as JwtPayload & { id?: unknown };
    } catch {
      throw new AppError(400, 'Полученный токен не валиден');
    }
    if (typeof decoded.id !== 'number') throw new AppError(400, 'Полученный токен не валиден');

    const user = await userRepository.findById(decoded.id);
    if (!user || user.resetToken !== token) {
      throw new AppError(400, 'Полученный токен не валиден');
    }

    await userRepository.update(user, {
      password: await bcrypt.hash(password, 10),
      resetToken: null,
    });
    return { message: 'Пароль успешно изменен!' };
  }

  async listUsers(): Promise<UserDto[]> {
    const users = await userRepository.findAll();
    return users.map((user) => new UserDto(user));
  }

  async getUser(id: number, actor: AuthUser): Promise<UserDto> {
    const user = await userRepository.findById(id);
    if (!user) throw new AppError(404, 'User not found');
    this.assertCanManageProfile(actor, user.id);
    return new UserDto(user);
  }

  async updateUser(id: number, payload: unknown, actor: AuthUser): Promise<UserDto> {
    const user = await userRepository.findById(id);
    if (!user) throw new AppError(404, 'User not found');
    this.assertCanManageProfile(actor, user.id);

    const data = asObject(payload);
    assertHasFields(data, ['email', 'first_name', 'last_name', 'password']);
    const email = readOptionalString(data, 'email', { maxLength: 255 });
    const first_name = readOptionalString(data, 'first_name', { maxLength: 100 });
    const last_name = readOptionalString(data, 'last_name', { maxLength: 100 });
    const password = readOptionalString(data, 'password', {
      minLength: 8,
      maxLength: 72,
      trim: false,
    });

    const updates: Partial<UserAttributes> = {};
    if (email !== undefined) {
      const normalized = normalizeEmail(email);
      assertValidEmail(normalized);
      const existing = await userRepository.findByEmail(normalized);
      if (existing && existing.id !== user.id) {
        throw new AppError(409, 'Пользователь с таким Email уже зарегистрирован');
      }
      updates.email = normalized;
    }
    if (first_name !== undefined) updates.first_name = first_name;
    if (last_name !== undefined) updates.last_name = last_name;
    if (password !== undefined) updates.password = await bcrypt.hash(password, 10);

    await userRepository.update(user, updates);
    return new UserDto(user);
  }

  async updateAvatar(id: number, file: UploadedFile | undefined, actor: AuthUser): Promise<UserDto> {
    const user = await userRepository.findById(id);
    if (!user) throw new AppError(404, 'User not found');
    this.assertCanManageProfile(actor, user.id);
    if (!file) throw new AppError(400, 'Прикрепите файл в поле avatar');

    const previousAvatar = user.avatar;
    const savedAvatar = await uploadService.saveImage(file, 'avatar');
    try {
      await userRepository.update(user, { avatar: savedAvatar });
    } catch (error) {
      await uploadService.removeImage(savedAvatar);
      throw error;
    }
    await uploadService.removeImage(previousAvatar);
    return new UserDto(user);
  }

  async deleteUser(id: number, actor: AuthUser): Promise<void> {
    const user = await userRepository.findById(id);
    if (!user) throw new AppError(404, 'User not found');
    this.assertCanManageProfile(actor, user.id);
    await userRepository.remove(user);
  }

  // Used by the bootstrap/seed module; never exposed as a public endpoint.
  async ensureAdminUser(
    email: string,
    password: string,
    firstName = 'Store',
    lastName = 'Admin',
  ): Promise<User> {
    const normalized = normalizeEmail(email);
    assertValidEmail(normalized);
    if (password.length < 8) {
      throw new AppError(400, 'Пароль администратора должен содержать не менее 8 символов');
    }
    const existing = await userRepository.findByEmail(normalized);
    if (existing) {
      if (existing.role !== 'ADMIN' || !existing.activated) {
        await userRepository.update(existing, { role: 'ADMIN', activated: true });
      }
      return existing;
    }
    return userRepository.create({
      email: normalized,
      password: await bcrypt.hash(password, 10),
      first_name: firstName,
      last_name: lastName,
      role: 'ADMIN',
      activated: true,
      activationLink: null,
      resetToken: null,
    });
  }
}

export default new UserService();
