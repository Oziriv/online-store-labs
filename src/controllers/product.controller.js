const { BaseController } = require('../utils/controller');
const { Product } = require('../models');

class ProductController extends BaseController {
  constructor() {
    super({
      model: Product,
      entityName: 'Product',
      rules: {
        name: { type: 'string', required: true, maxLength: 200 },
        image: { type: 'string', maxLength: 500 },
        description: { type: 'string', required: true, maxLength: 5000 },
        price: { type: 'number', required: true },
        category_id: { type: 'integer', min: 1 },
        stock_quantity: { type: 'integer', min: 0 },
      },
    });
  }
}

module.exports = new ProductController();
