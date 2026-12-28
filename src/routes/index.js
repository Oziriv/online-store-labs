const { Router } = require('express');
const { createCrudRouter } = require('./crud.routes');
const { auth } = require('../middlewares/auth.middleware');
const userController = require('../controllers/user.controller');
const categoryController = require('../controllers/category.controller');
const productController = require('../controllers/product.controller');
const reviewController = require('../controllers/review.controller');
const orderController = require('../controllers/order.controller');
const orderItemController = require('../controllers/orderItem.controller');

const router = Router();

// Authentication is public, while all profile and catalogue mutations are protected.
router.post('/users/registration', (req, res, next) => userController.register(req, res, next));
router.post('/users/login', (req, res, next) => userController.login(req, res, next));
router.get('/users/activate/:link', (req, res, next) => userController.activate(req, res, next));
router.get('/users', auth, (req, res, next) => userController.list(req, res, next));
router.get('/users/:id', auth, (req, res, next) => userController.getById(req, res, next));
router.put('/users/:id', auth, (req, res, next) => userController.update(req, res, next));
router.patch('/users/:id', auth, (req, res, next) => userController.update(req, res, next));
router.put('/users/:id/avatar', auth, (req, res, next) => userController.updateAvatar(req, res, next));
router.patch('/users/:id/avatar', auth, (req, res, next) => userController.updateAvatar(req, res, next));
router.delete('/users/:id', auth, (req, res, next) => userController.remove(req, res, next));

router.use('/categories', createCrudRouter(categoryController));
router.use('/products', createCrudRouter(productController));
router.use('/reviews', createCrudRouter(reviewController));
router.use('/orders', createCrudRouter(orderController));
router.use('/order-items', createCrudRouter(orderItemController));

module.exports = router;
