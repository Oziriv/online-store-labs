const nodemailer = require('nodemailer');

class MailService {
  get usesSmtp() {
    return Boolean(process.env.SMTP_HOST);
  }

  getTransporter() {
    if (this.transporter) return this.transporter;
    if (this.usesSmtp) {
      const port = Number(process.env.SMTP_PORT) || 1025;
      const options = {
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
      };
      if (process.env.SMTP_USER) {
        options.auth = {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD || '',
        };
      }
      this.transporter = nodemailer.createTransport(options);
    } else {
      this.transporter = nodemailer.createTransport({ jsonTransport: true });
    }
    return this.transporter;
  }

  async sendActivationLink(to, link) {
    const message = {
      from: process.env.SMTP_FROM || 'Online Store <no-reply@online-store.local>',
      to,
      subject: 'Активация аккаунта Online Store',
      text: `Здравствуйте!\n\nПодтвердите регистрацию по ссылке:\n${link}\n\nПосле активации вы сможете войти в аккаунт.`,
      html: `<p>Здравствуйте!</p><p>Подтвердите регистрацию по ссылке:</p><p><a href="${link}">${link}</a></p><p>После активации вы сможете войти в аккаунт.</p>`,
    };
    const info = await this.getTransporter().sendMail(message);
    if (!this.usesSmtp) {
      console.log(`[mail:dev] Activation link for ${to}: ${link}`);
    }
    return info;
  }
}

module.exports = new MailService();
