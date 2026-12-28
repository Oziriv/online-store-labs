const { Router } = require('express');
const { createCrudRouter } = require('./crud.routes');
const userController = require('../controllers/user.controller');
const categoryController = require('../controllers/category.controller');
const productController = require('../controllers/product.controller');
const reviewController = require('../controllers/review.controller');
const orderController = require('../controllers/order.controller');
const orderItemController = require('../controllers/orderItem.controller');

const router = Router();

router.use('/users', createCrudRouter(userController));
router.use('/categories', createCrudRouter(categoryController));
router.use('/products', createCrudRouter(productController));
router.use('/reviews', createCrudRouter(reviewController));
router.use('/orders', createCrudRouter(orderController));
router.use('/order-items', createCrudRouter(orderItemController));

module.exports = router;
