import { OrderDto } from '../dto/order.dto';
import { AppError } from '../errors/AppError';
import { Order, OrderAttributes } from '../models';
import orderRepository from '../repositories/order.repository';
import userRepository from '../repositories/user.repository';
import { AuthUser } from '../types/auth';
import {
  asObject,
  assertHasFields,
  readOptionalDate,
  readOptionalEnum,
  readOptionalInteger,
  readOptionalNumber,
  readRequiredInteger,
} from '../utils/validation';

export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

class OrderService {
  async list(actor: AuthUser): Promise<OrderDto[]> {
    const orders =
      actor.role === 'ADMIN'
        ? await orderRepository.findAll()
        : await orderRepository.findAllByUserId(actor.id);
    return orders.map((order) => new OrderDto(order));
  }

  async getById(id: number, actor: AuthUser): Promise<OrderDto> {
    const order = await this.requireOrder(id);
    this.assertCanView(order, actor);
    return new OrderDto(order);
  }

  async create(payload: unknown, actor: AuthUser): Promise<OrderDto> {
    const data = asObject(payload);
    const requestedUserId = readOptionalInteger(data, 'user_id', { min: 1 });
    let userId = actor.id;
    if (actor.role === 'ADMIN') {
      if (requestedUserId !== undefined) userId = requestedUserId;
    } else if (requestedUserId !== undefined && requestedUserId !== actor.id) {
      throw new AppError(403, 'Нельзя создать заказ от имени другого пользователя');
    }
    if (!(await userRepository.findById(userId))) {
      throw new AppError(400, 'Указанный пользователь не найден');
    }

    const date = readOptionalDate(data, 'date');
    const amount = readOptionalNumber(data, 'amount', { min: 0 });
    const requestedStatus = readOptionalEnum(data, 'status', ORDER_STATUSES);
    if (requestedStatus !== undefined && actor.role !== 'ADMIN' && requestedStatus !== 'pending') {
      throw new AppError(403, 'Устанавливать статус заказа может только администратор');
    }

    const order = await orderRepository.create({
      user_id: userId,
      ...(date !== undefined ? { date } : {}),
      ...(amount !== undefined ? { amount } : {}),
      status: actor.role === 'ADMIN' && requestedStatus ? requestedStatus : 'pending',
    });
    return new OrderDto(order);
  }

  async update(id: number, payload: unknown, actor: AuthUser): Promise<OrderDto> {
    this.assertAdmin(actor);
    const order = await this.requireOrder(id);
    const data = asObject(payload);
    assertHasFields(data, ['user_id', 'date', 'amount', 'status']);

    const updates: Partial<OrderAttributes> = {};
    const userId = readOptionalInteger(data, 'user_id', { min: 1 });
    if (userId !== undefined) {
      if (!(await userRepository.findById(userId))) {
        throw new AppError(400, 'Указанный пользователь не найден');
      }
      updates.user_id = userId;
    }
    const date = readOptionalDate(data, 'date');
    if (date !== undefined) updates.date = date;
    const amount = readOptionalNumber(data, 'amount', { min: 0 });
    if (amount !== undefined) updates.amount = amount;
    const status = readOptionalEnum(data, 'status', ORDER_STATUSES);
    if (status !== undefined) updates.status = status;

    await orderRepository.update(order, updates);
    return new OrderDto(order);
  }

  async delete(id: number, actor: AuthUser): Promise<void> {
    this.assertAdmin(actor);
    const order = await this.requireOrder(id);
    await orderRepository.remove(order);
  }

  private assertAdmin(actor: AuthUser): void {
    if (actor.role !== 'ADMIN') throw new AppError(403, 'Требуются права администратора');
  }

  private assertCanView(order: Order, actor: AuthUser): void {
    if (order.user_id !== actor.id && actor.role !== 'ADMIN') {
      throw new AppError(403, 'Нет доступа к этому заказу');
    }
  }

  private async requireOrder(id: number): Promise<Order> {
    const order = await orderRepository.findById(id);
    if (!order) throw new AppError(404, 'Order not found');
    return order;
  }
}

export default new OrderService();
