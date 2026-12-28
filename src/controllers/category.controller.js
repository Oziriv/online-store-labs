const { BaseController } = require('../utils/controller');
const { Category } = require('../models');

class CategoryController extends BaseController {
  constructor() {
    super({
      model: Category,
      entityName: 'Category',
      rules: {
        name: { type: 'string', required: true, maxLength: 200 },
        description: { type: 'string', required: true, maxLength: 5000 },
      },
    });
  }
}

module.exports = new CategoryController();
