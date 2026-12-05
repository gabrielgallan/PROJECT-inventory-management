import type { OrderItemEntity } from '../../domain/entities/order-item.entity.js'
import type { OrderItemDto } from '../dto/order-item.dto.js'

export class OrderItemsPresenter {
	static toHTTP(orderItem: OrderItemEntity): OrderItemDto {
		return {
			id: orderItem.id,
			productId: orderItem.productId,
			quantity: orderItem.quantity,
			unitPrice: orderItem.unitPrice,
		}
	}
}
