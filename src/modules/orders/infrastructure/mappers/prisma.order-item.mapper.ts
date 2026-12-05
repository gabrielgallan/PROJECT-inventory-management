import type {
	OrderItem as PersistedOrderItem,
	Prisma,
} from '../../../../infrastructure/database/prisma/client/client.js'
import { OrderItemEntity } from '../../domain/entities/order-item.entity.js'

export class PrismaOrderItemMapper {
	static toDomain(persisted: PersistedOrderItem): OrderItemEntity {
		return OrderItemEntity.create(
			{
				productId: persisted.productId,
				quantity: persisted.quantity,
				unitPrice: persisted.unitPrice,
			},
			persisted.id,
		)
	}

	static toPrisma(
		item: OrderItemEntity,
	): Prisma.OrderItemCreateWithoutOrderInput {
		return {
			id: item.id,
			productId: item.productId,
			quantity: item.quantity,
			unitPrice: item.unitPrice,
		}
	}
}
