import { env } from '../config/env';
import { Category, Product, User } from '../models';
import userService from '../services/user.service';

export async function ensureAdminUser(credentials: {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}): Promise<User> {
  return userService.ensureAdminUser(
    credentials.email,
    credentials.password,
    credentials.firstName ?? 'Store',
    credentials.lastName ?? 'Admin',
  );
}

const demoCategories = [
  { name: 'Электроника', description: 'Смартфоны, ноутбуки и аудиотехника' },
  { name: 'Дом и уют', description: 'Товары для дома, работы и отдыха' },
  { name: 'Аксессуары', description: 'Полезные мелочи и аксессуары на каждый день' },
];

const demoProducts = [
  {
    name: 'Ноутбук Aurora 14',
    description: 'Лёгкий ноутбук для работы и учёбы: 16 ГБ RAM, SSD 512 ГБ',
    price: 74990,
    stock_quantity: 12,
    category: 'Электроника',
  },
  {
    name: 'Смартфон Nova X',
    description: 'Смартфон с OLED-экраном 6.5", 256 ГБ памяти и камерой 50 Мп',
    price: 42990,
    stock_quantity: 25,
    category: 'Электроника',
  },
  {
    name: 'Беспроводные наушники Pulse',
    description: 'Накладные Bluetooth-наушники с активным шумоподавлением',
    price: 12990,
    stock_quantity: 30,
    category: 'Электроника',
  },
  {
    name: 'Настольная лампа Lumen',
    description: 'Светодиодная лампа с регулировкой яркости и тёплым светом',
    price: 4590,
    stock_quantity: 18,
    category: 'Дом и уют',
  },
  {
    name: 'Термокружка Trail 500',
    description: 'Стальная термокружка 500 мл, держит тепло до 8 часов',
    price: 2190,
    stock_quantity: 40,
    category: 'Аксессуары',
  },
];

export async function seedDemoData(): Promise<void> {
  if (env.adminEmail && env.adminPassword) {
    await ensureAdminUser({
      email: env.adminEmail,
      password: env.adminPassword,
      firstName: env.adminFirstName,
      lastName: env.adminLastName,
    });
    console.log(`Admin account is ready: ${env.adminEmail}`);
  } else if (env.seedDemo) {
    console.warn('SEED_DEMO=true, but ADMIN_EMAIL/ADMIN_PASSWORD are not configured');
  }

  if (!env.seedDemo) return;

  const categories = new Map<string, Category>();
  for (const item of demoCategories) {
    let category = await Category.findOne({ where: { name: item.name } });
    if (!category) {
      category = await Category.create({
        name: item.name,
        description: item.description,
      });
    }
    categories.set(item.name, category);
  }

  if ((await Product.count()) === 0) {
    await Product.bulkCreate(
      demoProducts.map((product) => ({
        name: product.name,
        description: product.description,
        price: product.price,
        stock_quantity: product.stock_quantity,
        category_id: categories.get(product.category)?.id ?? null,
        image: '/uploads/default-product.svg',
      })),
    );
    console.log(`Seeded ${demoProducts.length} demo products`);
  }
}
