function notFound(req, res) {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, _req, res, _next) {
  if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
    return res.status(401).json({ message: 'Пользователь не авторизован!' });
  }
  if (error.message && /size limit|too large|размер файла/i.test(error.message)) {
    return res.status(413).json({ message: 'Размер файла не должен превышать 5 МБ' });
  }
  if (error.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      message: 'A record with the same unique value already exists',
      errors: error.errors?.map((item) => item.message),
    });
  }
  if (error.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ message: 'Related record does not exist or is still in use' });
  }
  if (error.name === 'SequelizeValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: error.errors?.map((item) => item.message),
    });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error);
  const body = { message: status >= 500 ? 'Internal server error' : error.message };
  if (error.details) body.errors = error.details;
  return res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
