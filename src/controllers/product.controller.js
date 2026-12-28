const { BaseController, HttpError, parseId, validateInput } = require('../utils/controller');
const { Product } = require('../models');
const { saveUploadedImage, removeUploadedFile } = require('../services/upload.service');

const rules = {
  name: { type: 'string', required: true, maxLength: 200 },
  image: { type: 'string', maxLength: 500 },
  description: { type: 'string', required: true, maxLength: 5000 },
  price: { type: 'number', required: true },
  category_id: { type: 'integer', min: 1 },
  stock_quantity: { type: 'integer', min: 0 },
};

function normalizeBody(req) {
  const body = { ...(req.body || {}) };
  if (req.is('multipart/form-data')) {
    for (const field of ['price', 'category_id', 'stock_quantity']) {
      if (body[field] !== undefined && body[field] !== '') body[field] = Number(body[field]);
    }
  }
  return body;
}

class ProductController extends BaseController {
  constructor() {
    super({ model: Product, entityName: 'Product', rules });
  }

  async create(req, res, next) {
    let savedImage;
    try {
      const data = validateInput(normalizeBody(req), rules);
      if (req.files?.image) {
        savedImage = await saveUploadedImage(req.files.image, 'product');
        data.image = savedImage;
      }
      const product = await Product.create(data);
      savedImage = undefined;
      res.status(201).location(`/api/products/${product.id}`).json(product);
    } catch (error) {
      if (savedImage) await removeUploadedFile(savedImage);
      next(error);
    }
  }

  async update(req, res, next) {
    let savedImage;
    try {
      const id = parseId(req.params.id);
      const product = id === null ? null : await Product.findByPk(id);
      if (!product) throw new HttpError(404, 'Product not found');
      const data = validateInput(normalizeBody(req), rules, { partial: true });
      if (req.files?.image) {
        savedImage = await saveUploadedImage(req.files.image, 'product');
        data.image = savedImage;
      }
      const previousImage = product.image;
      await product.update(data);
      savedImage = undefined;
      if (req.files?.image) await removeUploadedFile(previousImage);
      res.json(product);
    } catch (error) {
      if (savedImage) await removeUploadedFile(savedImage);
      next(error);
    }
  }
}

module.exports = new ProductController();
