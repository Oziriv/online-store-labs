const jwt = require('jsonwebtoken');
const { User } = require('../models');

async function auth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Пользователь не авторизован!' });
    }
    const token = authHeader.slice(7).trim();
    if (!token) return res.status(401).json({ message: 'Пользователь не авторизован!' });
    const payload = jwt.verify(token, process.env.PRIVATEKEY || 'dev-only-secret');
    const user = await User.findByPk(payload.id);
    if (!user) return res.status(401).json({ message: 'Пользователь не авторизован!' });
    if (!user.activated) {
      return res.status(403).json({ message: 'Аккаунт не активирован. Перейдите по ссылке из письма.' });
    }
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Срок действия токена истёк' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Пользователь не авторизован!' });
    }
    return next(error);
  }
}

module.exports = { auth };
