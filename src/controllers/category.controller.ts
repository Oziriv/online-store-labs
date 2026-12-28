import { Request, Response } from 'express';
import categoryService from '../services/category.service';
import { parseId } from '../utils/validation';

class CategoryController {
  async list(_req: Request, res: Response): Promise<void> {
    res.json(await categoryService.list());
  }

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await categoryService.getById(parseId(req.params.id)));
  }

  async create(req: Request, res: Response): Promise<void> {
    const category = await categoryService.create(req.body);
    res.status(201).location(`/api/categories/${category.id}`).json(category);
  }

  async update(req: Request, res: Response): Promise<void> {
    res.json(await categoryService.update(parseId(req.params.id), req.body));
  }

  async remove(req: Request, res: Response): Promise<void> {
    await categoryService.delete(parseId(req.params.id));
    res.status(204).send();
  }
}

export default new CategoryController();
