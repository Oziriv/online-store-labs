import { OrderItemDto } from '../dto/orderItem.dto';
import { AppError } from '../errors/AppError';
import { OrderItem, OrderItemAttributes } from '../models';
import orderItemRepository from '../repositories/orderItem.repository';
import orderRepository from '../repositories/order.repository';
import productRepository from '../repositories/product.repository';
import { AuthUser } from '../types/auth';
import {
  asObject,
  assertHasFields,
  readOptionalInteger,
  readOptionalNumber,
  readRequiredInteger,
  readRequiredNumber,
} from '../utils/validation';

class OrderItemService {
  async list(actor: AuthUser): Promise<OrderItemDto[]> {
    this.assertAdmin(actor);
    const items = await orderItemRepository.findAll();
    return items.map((item) => new OrderItemDto(item));
  }

  async getById(id: number, actor: AuthUser): Promise<OrderItemDto> {
    this.assertAdmin(actor);
    return new OrderItemDto(await this.requireItem(id));
  }

  async create(payload: unknown, actor: AuthUser): Promise<OrderItemDto> {
    this.assertAdmin(actor);
    const data = asObject(payload);
    const orderId = readRequiredInteger(data, 'order_id', { min: 1 });
    const productId = readRequiredInteger(data, 'product_id', { min: 1 });
    const price = readRequiredNumber(data, 'price_at_a_time', { min: 0 });
    const quantity = readOptionalInteger(data, 'quantity', { min: 1 }) ?? 1;
    await this.assertOrderAndProduct(orderId, productId);

    const item = await orderItemRepository.create({
      order_id: orderId,
      product_id: productId,
      price_at_a_time: price,
      quantity,
    });
    await this.recalculateOrder(orderId);
    return new OrderItemDto(item);
  }

  async update(id: number, payload: unknown, actor: AuthUser): Promise<OrderItemDto> {
    this.assertAdmin(actor);
    const item = await this.requireItem(id);
    const data = asObject(payload);
    assertHasFields(data, ['order_id', 'product_id', 'price_at_a_time', 'quantity']);

    const updates: Partial<OrderItemAttributes> = {};
    const orderId = readOptionalInteger(data, 'order_id', { min: 1 });
    const productId = readOptionalInteger(data, 'product_id', { min: 1 });
    const price = readOptionalNumber(data, 'price_at_a_time', { min: 0 });
    const quantity = readOptionalInteger(data, 'quantity', { min: 1 });
    if (price !== undefined) updates.price_at_a_time = price;
    if (quantity !== undefined) updates.quantity = quantity;
    if (orderId !== undefined) updates.order_id = orderId;
    if (productId !== undefined) updates.product_id = productId;

    const targetOrderId = orderId ?? item.order_id;
    const targetProductId = productId ?? item.product_id;
    await this.assertOrderAndProduct(targetOrderId, targetProductId);

    const previousOrderId = item.order_id;
    await orderItemRepository.update(item, updates);
    await this.recalculateOrder(previousOrderId);
    if (targetOrderId !== previousOrderId) await this.recalculateOrder(targetOrderId);
    return new OrderItemDto(item);
  }

  async delete(id: number, actor: AuthUser): Promise<void> {
    this.assertAdmin(actor);
    const item = await this.requireItem(id);
    const orderId = item.order_id;
    await orderItemRepository.remove(item);
    await this.recalculateOrder(orderId);
  }

  private assertAdmin(actor: AuthUser): void {
    if (actor.role !== 'ADMIN') throw new AppError(403, 'Требуются права администратора');
  }

  private async requireItem(id: number): Promise<OrderItem> {
    const item = await orderItemRepository.findById(id);
    if (!item) throw new AppError(404, 'Order item not found');
    return item;
  }

  private async assertOrderAndProduct(orderId: number, productId: number): Promise<void> {
    if (!(await orderRepository.findById(orderId))) {
      throw new AppError(400, 'Указанный заказ не найден');
    }
    if (!(await productRepository.findById(productId))) {
      throw new AppError(400, 'Указанный товар не найден');
    }
  }

  private async recalculateOrder(orderId: number): Promise<void> {
    const order = await orderRepository.findById(orderId);
    if (!order) return;
    const items = await orderItemRepository.findByOrderId(orderId);
    const total = items.reduce(
      (sum, item) => sum + Number(item.price_at_a_time) * Number(item.quantity),
      0,
    );
    await orderRepository.update(order, {
      amount: Math.round((total + Number.EPSILON) * 100) / 100,
    });
  }
}

export default new OrderItemService();
