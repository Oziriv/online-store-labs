import { OrderItem } from '../models';

export class OrderItemDto {
  id: number;
  order_id: number;
  product_id: number;
  price_at_a_time: number;
  quantity: number;

  constructor(model: OrderItem) {
    this.id = model.id;
    this.order_id = model.order_id;
    this.product_id = model.product_id;
    this.price_at_a_time = Number(model.price_at_a_time);
    this.quantity = Number(model.quantity);
  }
}
