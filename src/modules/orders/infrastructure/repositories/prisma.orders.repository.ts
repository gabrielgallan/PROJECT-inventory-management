import { Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js'
import { OrderEntity, OrderStatus } from '../../domain/entities/order.entity.js'
import { OrderAlreadyCanceledError } from '../../domain/errors/order-already-canceled.error.js'
import type { IOrdersRepository } from '../../domain/repositories/orders.repository.js'
import { PrismaOrdersMapper } from '../mappers/prisma.orders.mapper.js'

@Injectable()
export class PrismaOrdersRepository implements IOrdersRepository {
	constructor(private prismaService: PrismaService) {}

	async create(order: OrderEntity): Promise<OrderEntity> {
		const persisted = await this.prismaService.client().order.create({
			data: PrismaOrdersMapper.toPrisma(order),
			include: { items: true },
		})

		return PrismaOrdersMapper.toDomain(persisted)
	}

	async findOneById(orderId: string): Promise<OrderEntity | null> {
		const order = await this.prismaService.client().order.findUnique({
			where: { id: orderId },
			include: { items: true },
		})

		if (!order) return null

		return PrismaOrdersMapper.toDomain(order)
	}

	async findOneByIdempotencyKey(
		idempotencyKey: string,
	): Promise<OrderEntity | null> {
		const order = await this.prismaService.client().order.findUnique({
			where: { idempotencyKey },
			include: { items: true },
		})

		if (!order) return null

		return PrismaOrdersMapper.toDomain(order)
	}

	async findMany({ page, limit }: PaginationParams): Promise<OrderEntity[]> {
		const orders = await this.prismaService.client().order.findMany({
			include: { items: true },
			orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
			skip: (page - 1) * limit,
			take: limit,
		})

		return orders.map(PrismaOrdersMapper.toDomain)
	}

	async cancel(order: OrderEntity): Promise<void> {
		order.cancel()

		const { count } = await this.prismaService.client().order.updateMany({
			where: { id: order.id, status: OrderStatus.CONFIRMED },
			data: {
				status: order.status,
				canceledAt: order.canceledAt,
				updatedAt: order.updatedAt,
			},
		})

		if (count === 0) {
			const persisted = await this.prismaService.client().order.findUnique({
				where: { id: order.id },
				select: { id: true },
			})

			if (!persisted) throw new ResourceNotFoundError()

			throw new OrderAlreadyCanceledError()
		}
	}
}
