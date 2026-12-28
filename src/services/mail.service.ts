import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';

class MailService {
  private transporter?: Transporter;

  get usesSmtp(): boolean {
    return Boolean(env.smtpHost);
  }

  private getTransporter(): Transporter {
    if (this.transporter) return this.transporter;

    if (env.smtpHost) {
      this.transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpPort === 465,
        ...(env.smtpUser
          ? { auth: { user: env.smtpUser, pass: env.smtpPassword } }
          : {}),
      });
    } else {
      // In development/test we keep the full message in memory and print its preview.
      this.transporter = nodemailer.createTransport({ jsonTransport: true });
    }
    return this.transporter;
  }

  private async send(to: string, subject: string, text: string, html: string): Promise<void> {
    const info = await this.getTransporter().sendMail({
      from: env.smtpFrom,
      to,
      subject,
      text,
      html,
    });

    if (!this.usesSmtp) {
      const preview = (info as { message?: string | Buffer }).message;
      if (preview) {
        const parsed = JSON.parse(preview.toString()) as { text?: string };
        console.log(`[mail:dev] ${to}: ${parsed.text ?? text}`);
      }
    }
  }

  async sendActivationLink(to: string, link: string): Promise<void> {
    await this.send(
      to,
      'Активация аккаунта Online Store',
      `Здравствуйте!\n\nПодтвердите регистрацию по ссылке:\n${link}\n\nПосле активации вы сможете войти в аккаунт.`,
      `<p>Здравствуйте!</p><p>Подтвердите регистрацию по ссылке:</p><p><a href="${link}">${link}</a></p><p>После активации вы сможете войти в аккаунт.</p>`,
    );
  }

  async sendPasswordRecoveryLink(to: string, link: string): Promise<void> {
    await this.send(
      to,
      'Восстановление пароля Online Store',
      `Здравствуйте!\n\nДля установки нового пароля перейдите по ссылке (действует 1 час):\n${link}\n\nЕсли вы не запрашивали восстановление пароля, просто проигнорируйте это письмо.`,
      `<p>Здравствуйте!</p><p>Для установки нового пароля перейдите по ссылке (действует 1 час):</p><p><a href="${link}">${link}</a></p><p>Если вы не запрашивали восстановление пароля, просто проигнорируйте это письмо.</p>`,
    );
  }
}

export default new MailService();
