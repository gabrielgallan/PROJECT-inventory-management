import type { OrderEntity } from '../../domain/entities/order.entity.js'
import type { OrderDto } from '../dto/order.dto.js'
import { OrderItemsPresenter } from './order-item.presenter.js'

export class OrdersPresenter {
	static toHTTP(order: OrderEntity): OrderDto {
		return {
			id: order.id,
			status: order.status,
			total: order.total,
			items: order.items.map(OrderItemsPresenter.toHTTP),
			createdAt: order.createdAt.toISOString(),
			updatedAt: order.updatedAt.toISOString(),
			canceledAt: order.canceledAt?.toISOString() ?? null,
		}
	}
}
