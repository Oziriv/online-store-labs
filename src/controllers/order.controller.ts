import { Request, Response } from 'express';
import orderService from '../services/order.service';
import { getAuthUser, parseId } from '../utils/validation';

class OrderController {
  async list(req: Request, res: Response): Promise<void> {
    res.json(await orderService.list(getAuthUser(req)));
  }

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await orderService.getById(parseId(req.params.id), getAuthUser(req)));
  }

  async create(req: Request, res: Response): Promise<void> {
    const order = await orderService.create(req.body, getAuthUser(req));
    res.status(201).location(`/api/orders/${order.id}`).json(order);
  }

  async update(req: Request, res: Response): Promise<void> {
    res.json(
      await orderService.update(parseId(req.params.id), req.body, getAuthUser(req)),
    );
  }

  async remove(req: Request, res: Response): Promise<void> {
    await orderService.delete(parseId(req.params.id), getAuthUser(req));
    res.status(204).send();
  }
}

export default new OrderController();
