import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import type { OrderEntity } from '../entities/order.entity.js'

export interface IOrdersRepository {
	create(order: OrderEntity): Promise<OrderEntity>
	findOneById(orderId: string): Promise<OrderEntity | null>
	findOneByIdempotencyKey(idempotencyKey: string): Promise<OrderEntity | null>
	findMany(pagination: PaginationParams): Promise<OrderEntity[]>
	cancel(order: OrderEntity): Promise<void>
}

export const OrdersRepository = Symbol.for('order:IOrdersRepository')
