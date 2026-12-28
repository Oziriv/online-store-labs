const { BaseController } = require('../utils/controller');
const { Order } = require('../models');

class OrderController extends BaseController {
  constructor() {
    super({
      model: Order,
      entityName: 'Order',
      rules: {
        user_id: { type: 'integer', required: true, min: 1 },
        date: { type: 'date' },
        amount: { type: 'number' },
        status: {
          type: 'enum',
          values: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'],
        },
      },
    });
  }
}

module.exports = new OrderController();
