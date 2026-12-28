import { Request, Response } from 'express';
import productService from '../services/product.service';
import {
  convertMultipartNumbers,
  getSingleUploadedFile,
  parseId,
} from '../utils/validation';

class ProductController {
  async list(_req: Request, res: Response): Promise<void> {
    res.json(await productService.list());
  }

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await productService.getById(parseId(req.params.id)));
  }

  async create(req: Request, res: Response): Promise<void> {
    const body = convertMultipartNumbers(
      req.body,
      ['price', 'category_id', 'stock_quantity'],
      Boolean(req.is('multipart/form-data')),
    );
    const product = await productService.create(body, getSingleUploadedFile(req, 'image'));
    res.status(201).location(`/api/products/${product.id}`).json(product);
  }

  async update(req: Request, res: Response): Promise<void> {
    const body = convertMultipartNumbers(
      req.body,
      ['price', 'category_id', 'stock_quantity'],
      Boolean(req.is('multipart/form-data')),
    );
    res.json(
      await productService.update(
        parseId(req.params.id),
        body,
        getSingleUploadedFile(req, 'image'),
      ),
    );
  }

  async remove(req: Request, res: Response): Promise<void> {
    await productService.delete(parseId(req.params.id));
    res.status(204).send();
  }
}

export default new ProductController();
