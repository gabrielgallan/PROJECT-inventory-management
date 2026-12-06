import type { Prisma } from '../../../../infrastructure/database/prisma/client/client.js'
import { OrderEntity, OrderStatus } from '../../domain/entities/order.entity.js'
import { PrismaOrderItemMapper } from './prisma.order-item.mapper.js'

type PersistedOrder = Prisma.OrderGetPayload<{ include: { items: true } }>

export class PrismaOrdersMapper {
	static toDomain(persisted: PersistedOrder): OrderEntity {
		return OrderEntity.create(
			{
				idempotencyKey: persisted.idempotencyKey,
				status: persisted.status as OrderStatus,
				total: persisted.total,
				items: persisted.items.map(PrismaOrderItemMapper.toDomain),
				createdAt: persisted.createdAt,
				updatedAt: persisted.updatedAt,
				canceledAt: persisted.canceledAt,
			},
			persisted.id,
		)
	}

	static toPrisma(order: OrderEntity): Prisma.OrderCreateInput {
		return {
			id: order.id,
			idempotencyKey: order.idempotencyKey,
			status: order.status,
			total: order.total,
			createdAt: order.createdAt,
			updatedAt: order.updatedAt,
			canceledAt: order.canceledAt,
			items: {
				create: order.items.map(PrismaOrderItemMapper.toPrisma),
			},
		}
	}
}
