import { sequelize } from '../config/db';
import { env } from '../config/env';
import { seedDemoData } from '../bootstrap/seed';

async function main(): Promise<void> {
  await sequelize.sync();
  await seedDemoData();
  if (!env.seedDemo) {
    console.log('Seed finished: SEED_DEMO is not true, so only the configured admin was checked.');
  } else {
    console.log('Seed finished.');
  }
  await sequelize.close();
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
