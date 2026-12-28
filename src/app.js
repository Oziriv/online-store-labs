const express = require('express');
const cors = require('cors');
const fileUpload = require('express-fileupload');
const apiRouter = require('./routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');
const { getUploadDirectory } = require('./services/upload.service');

const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(
  fileUpload({
    limits: { fileSize: 5 * 1024 * 1024 },
    abortOnLimit: true,
    responseOnLimit: 'Размер файла не должен превышать 5 МБ',
  }),
);
app.use('/uploads', express.static(getUploadDirectory()));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', apiRouter);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
