const { BaseController } = require('../utils/controller');
const { OrderItem } = require('../models');

class OrderItemController extends BaseController {
  constructor() {
    super({
      model: OrderItem,
      entityName: 'Order item',
      rules: {
        order_id: { type: 'integer', required: true, min: 1 },
        product_id: { type: 'integer', required: true, min: 1 },
        price_at_a_time: { type: 'number', required: true },
        quantity: { type: 'integer', required: true, min: 1 },
      },
    });
  }
}

module.exports = new OrderItemController();
