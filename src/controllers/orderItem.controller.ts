import { Request, Response } from 'express';
import orderItemService from '../services/orderItem.service';
import { getAuthUser, parseId } from '../utils/validation';

class OrderItemController {
  async list(req: Request, res: Response): Promise<void> {
    res.json(await orderItemService.list(getAuthUser(req)));
  }

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await orderItemService.getById(parseId(req.params.id), getAuthUser(req)));
  }

  async create(req: Request, res: Response): Promise<void> {
    const item = await orderItemService.create(req.body, getAuthUser(req));
    res.status(201).location(`/api/order-items/${item.id}`).json(item);
  }

  async update(req: Request, res: Response): Promise<void> {
    res.json(
      await orderItemService.update(parseId(req.params.id), req.body, getAuthUser(req)),
    );
  }

  async remove(req: Request, res: Response): Promise<void> {
    await orderItemService.delete(parseId(req.params.id), getAuthUser(req));
    res.status(204).send();
  }
}

export default new OrderItemController();
