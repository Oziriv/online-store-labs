import { Order } from '../models';

export class OrderDto {
  id: number;
  user_id: number;
  date: string;
  amount: number;
  status: string;

  constructor(model: Order) {
    this.id = model.id;
    this.user_id = model.user_id;
    this.date = new Date(model.date).toISOString();
    this.amount = Number(model.amount);
    this.status = model.status;
  }
}
