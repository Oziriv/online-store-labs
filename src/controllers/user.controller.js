const { BaseController } = require('../utils/controller');
const { User } = require('../models');

function sanitizeUser(user) {
  const plain = user.get({ plain: true });
  delete plain.password;
  delete plain.resetToken;
  delete plain.activationLink;
  return plain;
}

class UserController extends BaseController {
  constructor() {
    super({
      model: User,
      entityName: 'User',
      sanitize: sanitizeUser,
      rules: {
        email: { type: 'string', required: true, maxLength: 255 },
        password: { type: 'string', required: true, maxLength: 255 },
        first_name: { type: 'string', required: true, maxLength: 100 },
        last_name: { type: 'string', required: true, maxLength: 100 },
        avatar: { type: 'string', maxLength: 500 },
        activationLink: { type: 'string', maxLength: 255 },
        activated: { type: 'boolean' },
        resetToken: { type: 'string', maxLength: 255 },
      },
    });
  }
}

module.exports = new UserController();
