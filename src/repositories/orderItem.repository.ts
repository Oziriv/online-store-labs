import {
  OrderItem,
  OrderItemAttributes,
  OrderItemCreationAttributes,
} from '../models';

type OrderItemUpdatable = Partial<
  Pick<OrderItemAttributes, 'order_id' | 'product_id' | 'price_at_a_time' | 'quantity'>
>;

class OrderItemRepository {
  async findAll(): Promise<OrderItem[]> {
    return OrderItem.findAll({ order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<OrderItem | null> {
    return OrderItem.findByPk(id);
  }

  async findByOrderId(orderId: number): Promise<OrderItem[]> {
    return OrderItem.findAll({ where: { order_id: orderId }, order: [['id', 'ASC']] });
  }

  async create(data: OrderItemCreationAttributes): Promise<OrderItem> {
    return OrderItem.create(data);
  }

  async update(item: OrderItem, data: OrderItemUpdatable): Promise<OrderItem> {
    await item.update(data);
    return item;
  }

  async remove(item: OrderItem): Promise<void> {
    await item.destroy();
  }
}

export default new OrderItemRepository();
