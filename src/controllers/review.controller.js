const { BaseController } = require('../utils/controller');
const { Review } = require('../models');

class ReviewController extends BaseController {
  constructor() {
    super({
      model: Review,
      entityName: 'Review',
      rules: {
        product_id: { type: 'integer', required: true, min: 1 },
        user_id: { type: 'integer', required: true, min: 1 },
        text: { type: 'string', required: true, maxLength: 5000 },
      },
    });
  }
}

module.exports = new ReviewController();
