import { Request, Response } from 'express';
import reviewService from '../services/review.service';
import { getAuthUser, parseId } from '../utils/validation';

class ReviewController {
  async list(_req: Request, res: Response): Promise<void> {
    res.json(await reviewService.list());
  }

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await reviewService.getById(parseId(req.params.id)));
  }

  async create(req: Request, res: Response): Promise<void> {
    const review = await reviewService.create(req.body, getAuthUser(req));
    res.status(201).location(`/api/reviews/${review.id}`).json(review);
  }

  async update(req: Request, res: Response): Promise<void> {
    res.json(
      await reviewService.update(parseId(req.params.id), req.body, getAuthUser(req)),
    );
  }

  async remove(req: Request, res: Response): Promise<void> {
    await reviewService.delete(parseId(req.params.id), getAuthUser(req));
    res.status(204).send();
  }
}

export default new ReviewController();
