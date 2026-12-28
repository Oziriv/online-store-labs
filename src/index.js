require('dotenv').config();

const app = require('./app');
const { sequelize } = require('./config/database');
require('./models');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';

async function start() {
  await sequelize.authenticate();
  await sequelize.sync();
  const server = app.listen(port, host, () => {
    console.log(`Online Store API is listening on http://${host}:${port}`);
  });

  function shutdown(signal) {
    console.log(`${signal} received, stopping server`);
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  console.error('Failed to start the application:', error);
  process.exit(1);
});
