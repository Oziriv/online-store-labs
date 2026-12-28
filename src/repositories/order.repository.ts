import {
  Order,
  OrderAttributes,
  OrderCreationAttributes,
} from '../models';

type OrderUpdatable = Partial<Pick<OrderAttributes, 'user_id' | 'date' | 'amount' | 'status'>>;

class OrderRepository {
  async findAll(): Promise<Order[]> {
    return Order.findAll({ order: [['id', 'ASC']] });
  }

  async findAllByUserId(userId: number): Promise<Order[]> {
    return Order.findAll({ where: { user_id: userId }, order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<Order | null> {
    return Order.findByPk(id);
  }

  async create(data: OrderCreationAttributes): Promise<Order> {
    return Order.create(data);
  }

  async update(order: Order, data: OrderUpdatable): Promise<Order> {
    await order.update(data);
    return order;
  }

  async remove(order: Order): Promise<void> {
    await order.destroy();
  }
}

export default new OrderRepository();
