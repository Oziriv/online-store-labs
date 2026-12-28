const { Router } = require('express');
const { auth } = require('../middlewares/auth.middleware');

function createCrudRouter(controller, { protectMutations = true } = {}) {
  const router = Router();
  const mutation = protectMutations ? [auth] : [];
  router.get('/', (req, res, next) => controller.list(req, res, next));
  router.get('/:id', (req, res, next) => controller.getById(req, res, next));
  router.post('/', ...mutation, (req, res, next) => controller.create(req, res, next));
  router.put('/:id', ...mutation, (req, res, next) => controller.update(req, res, next));
  router.patch('/:id', ...mutation, (req, res, next) => controller.update(req, res, next));
  router.delete('/:id', ...mutation, (req, res, next) => controller.remove(req, res, next));
  return router;
}

module.exports = { createCrudRouter };
