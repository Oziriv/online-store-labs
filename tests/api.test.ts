import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import app from '../src/app';
import { env } from '../src/config/env';
import { sequelize } from '../src/config/db';
import { ensureAdminUser } from '../src/bootstrap/seed';
import { User } from '../src/models';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z2S8AAAAASUVORK5CYII=',
  'base64',
);

describe('Online Store API (TypeScript clean architecture)', () => {
  let adminToken = '';
  let userToken = '';
  let secondUserToken = '';
  let userId = 0;
  let secondUserId = 0;
  let categoryId = 0;
  let productId = 0;
  let secondProductId = 0;
  let reviewId = 0;
  let orderId = 0;
  let orderItemId = 0;
  let orderItem2Id = 0;
  let firstAvatarPath = '';
  let secondAvatarPath = '';

  const auth = (token: string): { Authorization: string } => ({
    Authorization: `Bearer ${token}`,
  });

  async function registerAndActivate(email: string): Promise<string> {
    const registration = await request(app).post('/api/users/registration').send({
      email,
      password: 'Password123',
      first_name: 'Second',
      last_name: 'User',
    });
    assert.equal(registration.status, 201);
    assert.ok(registration.body.activationUrl);
    const activationPath = new URL(registration.body.activationUrl as string).pathname;
    const activation = await request(app).get(activationPath);
    assert.equal(activation.status, 200);
    const login = await request(app)
      .post('/api/users/login')
      .send({ email, password: 'Password123' });
    assert.equal(login.status, 200);
    return login.body.token as string;
  }

  before(async () => {
    await sequelize.sync({ force: true });
    fs.rmSync(path.join(process.cwd(), 'uploads-test'), { recursive: true, force: true });
    await ensureAdminUser({
      email: 'admin@test.local',
      password: 'Admin12345',
      firstName: 'Admin',
      lastName: 'Tester',
    });
  });

  after(async () => {
    fs.rmSync(path.join(process.cwd(), 'uploads-test'), { recursive: true, force: true });
    await sequelize.close();
  });

  it('exposes health, service info and JSON 404 responses', async () => {
    const health = await request(app).get('/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { status: 'ok' });

    const root = await request(app).get('/');
    assert.equal(root.status, 200);
    assert.equal(root.body.name, 'Online Store API');

    const missing = await request(app).get('/api/unknown-route');
    assert.equal(missing.status, 404);
    assert.match(missing.body.message, /not found/i);
  });

  it('logs in the seeded administrator and validates credentials', async () => {
    const login = await request(app)
      .post('/api/users/login')
      .send({ email: 'admin@test.local', password: 'Admin12345' });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'ADMIN');
    assert.equal(login.body.user.password, undefined);
    assert.equal(login.body.user.activationLink, undefined);
    adminToken = login.body.token as string;

    const wrong = await request(app)
      .post('/api/users/login')
      .send({ email: 'admin@test.local', password: 'wrong-password' });
    assert.equal(wrong.status, 401);
  });

  it('provides protected category CRUD with admin role checks', async () => {
    const list = await request(app).get('/api/categories');
    assert.equal(list.status, 200);
    assert.deepEqual(list.body, []);

    const anonymous = await request(app)
      .post('/api/categories')
      .send({ name: 'Электроника', description: 'Гаджеты' });
    assert.equal(anonymous.status, 401);

    const invalid = await request(app)
      .post('/api/categories')
      .set(auth(adminToken))
      .send({ description: 'Нет названия' });
    assert.equal(invalid.status, 400);
    assert.ok(Array.isArray(invalid.body.errors));

    const created = await request(app)
      .post('/api/categories')
      .set(auth(adminToken))
      .send({ name: 'Электроника', description: 'Гаджеты' });
    assert.equal(created.status, 201);
    categoryId = created.body.id as number;

    const fetched = await request(app).get(`/api/categories/${categoryId}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.name, 'Электроника');

    const updated = await request(app)
      .patch(`/api/categories/${categoryId}`)
      .set(auth(adminToken))
      .send({ description: 'Смартфоны, ноутбуки и аудиотехника' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.description, 'Смартфоны, ноутбуки и аудиотехника');
  });

  it('creates, reads and updates products, including numeric validation', async () => {
    const products = await request(app).get('/api/products');
    assert.equal(products.status, 200);
    assert.deepEqual(products.body, []);

    const anonymous = await request(app).post('/api/products').send({
      name: 'Телефон',
      description: 'Описание',
      price: 1000,
    });
    assert.equal(anonymous.status, 401);

    const created = await request(app)
      .post('/api/products')
      .set(auth(adminToken))
      .send({
        name: 'Тестовый товар',
        description: 'Описание тестового товара',
        price: 1000,
        category_id: categoryId,
        stock_quantity: 5,
      });
    assert.equal(created.status, 201);
    productId = created.body.id as number;
    assert.equal(created.body.price, 1000);
    assert.equal(created.body.image, '/uploads/default-product.svg');

    const fetched = await request(app).get(`/api/products/${productId}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.category_id, categoryId);

    const updated = await request(app)
      .patch(`/api/products/${productId}`)
      .set(auth(adminToken))
      .send({ price: 1200.5, stock_quantity: 7 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.price, 1200.5);
    assert.equal(updated.body.stock_quantity, 7);

    const wrongType = await request(app)
      .patch(`/api/products/${productId}`)
      .set(auth(adminToken))
      .send({ price: '1200' });
    assert.equal(wrongType.status, 400);

    const missingCategory = await request(app)
      .post('/api/products')
      .set(auth(adminToken))
      .send({ name: 'X', description: 'Y', price: 10, category_id: 999999 });
    assert.equal(missingCategory.status, 400);

    const notFound = await request(app).get('/api/products/999999');
    assert.equal(notFound.status, 404);
  });

  it('registers with an avatar, checks email activation and hides sensitive fields', async () => {
    const registration = await request(app)
      .post('/api/users/registration')
      .field('email', 'user1@test.local')
      .field('password', 'Password123')
      .field('first_name', 'Ivan')
      .field('last_name', 'Petrov')
      .attach('avatar', png, { filename: 'avatar.png', contentType: 'image/png' });
    assert.equal(registration.status, 201);
    assert.ok(registration.body.activationUrl);
    assert.ok(registration.body.token);
    assert.equal(registration.body.user.email, 'user1@test.local');
    assert.equal(registration.body.user.activated, false);
    assert.equal(registration.body.user.role, 'USER');
    assert.equal(registration.body.user.password, undefined);
    assert.equal(registration.body.user.activationLink, undefined);
    assert.equal(registration.body.user.resetToken, undefined);
    assert.match(registration.body.user.avatar, /^\/uploads\/avatar-/);
    userId = registration.body.user.id as number;
    firstAvatarPath = registration.body.user.avatar as string;

    const savedUser = await User.findByPk(userId);
    assert.ok(savedUser);
    assert.notEqual(savedUser.password, 'Password123');
    assert.match(savedUser.password, /^\$2[aby]\$/);
    assert.ok(fs.existsSync(path.join(env.uploadDir, path.basename(firstAvatarPath))));

    const duplicate = await request(app).post('/api/users/registration').send({
      email: 'user1@test.local',
      password: 'Password123',
      first_name: 'Ivan',
      last_name: 'Petrov',
    });
    assert.equal(duplicate.status, 409);

    const beforeActivation = await request(app)
      .post('/api/users/login')
      .send({ email: 'user1@test.local', password: 'Password123' });
    assert.equal(beforeActivation.status, 403);

    const activationPath = new URL(registration.body.activationUrl as string).pathname;
    const activated = await request(app).get(activationPath);
    assert.equal(activated.status, 200);
    assert.equal(activated.body.user.activated, true);
    const repeatedActivation = await request(app).get(activationPath);
    assert.equal(repeatedActivation.status, 200);

    const login = await request(app)
      .post('/api/users/login')
      .send({ email: 'USER1@test.local', password: 'Password123' });
    assert.equal(login.status, 200);
    userToken = login.body.token as string;

    const check = await request(app).get('/api/users/check').set(auth(userToken));
    assert.equal(check.status, 200);
    assert.equal(check.body.user.id, userId);

    const me = await request(app).get('/api/users/me').set(auth(userToken));
    assert.equal(me.status, 200);
    assert.equal(me.body.email, 'user1@test.local');

    const forbiddenList = await request(app).get('/api/users').set(auth(userToken));
    assert.equal(forbiddenList.status, 403);
    const adminList = await request(app).get('/api/users').set(auth(adminToken));
    assert.equal(adminList.status, 200);
    assert.ok(adminList.body.every((item: { password?: string }) => item.password === undefined));

    const profile = await request(app)
      .patch(`/api/users/${userId}`)
      .set(auth(userToken))
      .send({ first_name: 'Иван' });
    assert.equal(profile.status, 200);
    assert.equal(profile.body.first_name, 'Иван');

    const badAvatar = await request(app)
      .put(`/api/users/${userId}/avatar`)
      .set(auth(userToken))
      .attach('avatar', Buffer.from('definitely not a png'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    assert.equal(badAvatar.status, 400);

    const newAvatar = await request(app)
      .put(`/api/users/${userId}/avatar`)
      .set(auth(userToken))
      .attach('avatar', png, { filename: 'avatar2.png', contentType: 'image/png' });
    assert.equal(newAvatar.status, 200);
    secondAvatarPath = newAvatar.body.avatar as string;
    assert.notEqual(secondAvatarPath, firstAvatarPath);
    assert.ok(fs.existsSync(path.join(env.uploadDir, path.basename(secondAvatarPath))));
    assert.equal(fs.existsSync(path.join(env.uploadDir, path.basename(firstAvatarPath))), false);
  });

  it('recovers a password with a single-use JWT reset link', async () => {
    const forgot = await request(app)
      .post('/api/users/forgot-password')
      .send({ email: 'user1@test.local' });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.body.resetUrl);

    const resetPath = new URL(forgot.body.resetUrl as string).pathname;
    const reset = await request(app).post(resetPath).send({ password: 'NewPassword123' });
    assert.equal(reset.status, 200);

    const oldLogin = await request(app)
      .post('/api/users/login')
      .send({ email: 'user1@test.local', password: 'Password123' });
    assert.equal(oldLogin.status, 401);
    const newLogin = await request(app)
      .post('/api/users/login')
      .send({ email: 'user1@test.local', password: 'NewPassword123' });
    assert.equal(newLogin.status, 200);
    userToken = newLogin.body.token as string;

    const reuse = await request(app).post(resetPath).send({ password: 'AnotherPassword123' });
    assert.equal(reuse.status, 400);

    const unknownEmail = await request(app)
      .post('/api/users/forgot-password')
      .send({ email: 'nobody@test.local' });
    assert.equal(unknownEmail.status, 404);
  });

  it('uploads product images, checks file signatures and serves uploads statically', async () => {
    const created = await request(app)
      .post('/api/products')
      .set(auth(adminToken))
      .field('name', 'Товар с фотографией')
      .field('description', 'Описание товара с изображением')
      .field('price', '1999.50')
      .field('category_id', String(categoryId))
      .field('stock_quantity', '4')
      .attach('image', png, { filename: 'product.png', contentType: 'image/png' });
    assert.equal(created.status, 201);
    assert.equal(created.body.price, 1999.5);
    assert.equal(created.body.stock_quantity, 4);
    assert.match(created.body.image, /^\/uploads\/product-/);
    secondProductId = created.body.id as number;

    const image = await request(app).get(created.body.image as string);
    assert.equal(image.status, 200);
    assert.match(image.headers['content-type'] as string, /image\/png/);
    assert.ok(image.body.length > 0);

    const wrongMime = await request(app)
      .post('/api/products')
      .set(auth(adminToken))
      .field('name', 'Плохой файл')
      .field('description', 'Описание')
      .field('price', '10')
      .attach('image', Buffer.from('<script>alert(1)</script>'), {
        filename: 'payload.png',
        contentType: 'image/png',
      });
    assert.equal(wrongMime.status, 400);
    assert.equal((await request(app).get('/api/products')).body.length, 2);
  });

  it('manages reviews with author and administrator permissions', async () => {
    secondUserToken = await registerAndActivate('user2@test.local');
    const secondLogin = await request(app)
      .post('/api/users/login')
      .send({ email: 'user2@test.local', password: 'Password123' });
    secondUserId = secondLogin.body.user.id as number;
    assert.notEqual(secondUserId, userId);

    const anonymous = await request(app).post('/api/reviews').send({
      product_id: productId,
      text: 'Анонимный отзыв',
    });
    assert.equal(anonymous.status, 401);

    const created = await request(app)
      .post('/api/reviews')
      .set(auth(userToken))
      .send({ product_id: productId, user_id: secondUserId, text: 'Отличный товар' });
    assert.equal(created.status, 201);
    reviewId = created.body.id as number;
    assert.equal(created.body.user_id, userId);

    const forbiddenEdit = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .set(auth(secondUserToken))
      .send({ text: 'Чужое изменение' });
    assert.equal(forbiddenEdit.status, 403);

    const ownEdit = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .set(auth(userToken))
      .send({ text: 'Обновлённый отзыв' });
    assert.equal(ownEdit.status, 200);
    assert.equal(ownEdit.body.text, 'Обновлённый отзыв');

    const publicList = await request(app).get('/api/reviews');
    assert.equal(publicList.status, 200);
    assert.equal(publicList.body.length, 1);

    const adminEdit = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .set(auth(adminToken))
      .send({ text: 'Отзыв проверен администратором' });
    assert.equal(adminEdit.status, 200);

    const forbiddenDelete = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set(auth(secondUserToken));
    assert.equal(forbiddenDelete.status, 403);
    const adminDelete = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set(auth(adminToken));
    assert.equal(adminDelete.status, 204);
  });

  it('creates orders and recalculates their totals from order items', async () => {
    const forbiddenCreate = await request(app)
      .post('/api/orders')
      .set(auth(userToken))
      .send({ amount: 10, status: 'paid' });
    assert.equal(forbiddenCreate.status, 403);

    const created = await request(app)
      .post('/api/orders')
      .set(auth(userToken))
      .send({ amount: 0 });
    assert.equal(created.status, 201);
    orderId = created.body.id as number;
    assert.equal(created.body.user_id, userId);
    assert.equal(created.body.status, 'pending');

    const ownList = await request(app).get('/api/orders').set(auth(userToken));
    assert.equal(ownList.status, 200);
    assert.equal(ownList.body.length, 1);
    const otherList = await request(app).get('/api/orders').set(auth(secondUserToken));
    assert.equal(otherList.status, 200);
    assert.equal(otherList.body.length, 0);
    const forbiddenRead = await request(app)
      .get(`/api/orders/${orderId}`)
      .set(auth(secondUserToken));
    assert.equal(forbiddenRead.status, 403);
    const adminList = await request(app).get('/api/orders').set(auth(adminToken));
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.length, 1);

    const forbiddenUpdate = await request(app)
      .patch(`/api/orders/${orderId}`)
      .set(auth(userToken))
      .send({ status: 'paid' });
    assert.equal(forbiddenUpdate.status, 403);

    const adminUpdate = await request(app)
      .patch(`/api/orders/${orderId}`)
      .set(auth(adminToken))
      .send({ status: 'paid', amount: 123.45 });
    assert.equal(adminUpdate.status, 200);
    assert.equal(adminUpdate.body.status, 'paid');
    assert.equal(adminUpdate.body.amount, 123.45);

    const invalidOwner = await request(app)
      .post('/api/orders')
      .set(auth(adminToken))
      .send({ user_id: 999999 });
    assert.equal(invalidOwner.status, 400);

    const forbiddenItem = await request(app)
      .post('/api/order-items')
      .set(auth(userToken))
      .send({ order_id: orderId, product_id: productId, price_at_a_time: 1000, quantity: 2 });
    assert.equal(forbiddenItem.status, 403);

    const firstItem = await request(app)
      .post('/api/order-items')
      .set(auth(adminToken))
      .send({ order_id: orderId, product_id: productId, price_at_a_time: 1000, quantity: 2 });
    assert.equal(firstItem.status, 201);
    orderItemId = firstItem.body.id as number;
    let order = await request(app).get(`/api/orders/${orderId}`).set(auth(adminToken));
    assert.equal(order.body.amount, 2000);

    const secondItem = await request(app)
      .post('/api/order-items')
      .set(auth(adminToken))
      .send({
        order_id: orderId,
        product_id: secondProductId,
        price_at_a_time: 50.25,
        quantity: 2,
      });
    assert.equal(secondItem.status, 201);
    orderItem2Id = secondItem.body.id as number;
    order = await request(app).get(`/api/orders/${orderId}`).set(auth(adminToken));
    assert.equal(order.body.amount, 2100.5);

    const updatedItem = await request(app)
      .patch(`/api/order-items/${orderItemId}`)
      .set(auth(adminToken))
      .send({ quantity: 3 });
    assert.equal(updatedItem.status, 200);
    order = await request(app).get(`/api/orders/${orderId}`).set(auth(adminToken));
    assert.equal(order.body.amount, 3100.5);

    const deletedItem = await request(app)
      .delete(`/api/order-items/${orderItem2Id}`)
      .set(auth(adminToken));
    assert.equal(deletedItem.status, 204);
    order = await request(app).get(`/api/orders/${orderId}`).set(auth(adminToken));
    assert.equal(order.body.amount, 3000);

    const allItems = await request(app).get('/api/order-items').set(auth(adminToken));
    assert.equal(allItems.status, 200);
    assert.equal(allItems.body.length, 1);
  });

  it('handles deleting orders, categories and products with relations', async () => {
    const deletedOrder = await request(app)
      .delete(`/api/orders/${orderId}`)
      .set(auth(adminToken));
    assert.equal(deletedOrder.status, 204);
    const missingOrder = await request(app)
      .get(`/api/orders/${orderId}`)
      .set(auth(adminToken));
    assert.equal(missingOrder.status, 404);
    const itemsAfterOrderDelete = await request(app)
      .get('/api/order-items')
      .set(auth(adminToken));
    assert.equal(itemsAfterOrderDelete.status, 200);
    assert.deepEqual(itemsAfterOrderDelete.body, []);

    const deletedCategory = await request(app)
      .delete(`/api/categories/${categoryId}`)
      .set(auth(adminToken));
    assert.equal(deletedCategory.status, 204);
    const productAfterCategoryDelete = await request(app).get(`/api/products/${productId}`);
    assert.equal(productAfterCategoryDelete.status, 200);
    assert.equal(productAfterCategoryDelete.body.category_id, null);

    const deletedProduct = await request(app)
      .delete(`/api/products/${productId}`)
      .set(auth(adminToken));
    assert.equal(deletedProduct.status, 204);
    assert.equal((await request(app).get(`/api/products/${productId}`)).status, 404);
    const deletedSecondProduct = await request(app)
      .delete(`/api/products/${secondProductId}`)
      .set(auth(adminToken));
    assert.equal(deletedSecondProduct.status, 204);
  });

  it('returns correct errors for invalid tokens, ids and malformed JSON', async () => {
    assert.equal((await request(app).get('/api/users/me')).status, 401);
    assert.equal(
      (await request(app).get('/api/users/me').set(auth('not-a-jwt'))).status,
      401,
    );
    assert.equal((await request(app).get('/api/products/not-a-number')).status, 400);

    const malformed = await request(app)
      .post('/api/categories')
      .set(auth(adminToken))
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    assert.equal(malformed.status, 400);

    const extraFields = await request(app)
      .patch(`/api/users/${userId}`)
      .set(auth(userToken))
      .send({ role: 'ADMIN' });
    assert.equal(extraFields.status, 400);

    const selfDelete = await request(app)
      .delete(`/api/users/${secondUserId}`)
      .set(auth(secondUserToken));
    assert.equal(selfDelete.status, 204);
    const deletedSession = await request(app).get('/api/users/me').set(auth(secondUserToken));
    assert.equal(deletedSession.status, 401);
  });
});
