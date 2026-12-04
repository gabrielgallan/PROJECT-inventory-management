import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service.js'
import { StockEntity } from '../../../domain/entities/stock.entity.js'
import { IStockRepository } from '../../../domain/repositories/stock.repository.js'
import { PrismaStockMapper } from '../../mappers/prisma.stock.mapper.js'

@Injectable()
export class PrismaStockRepository implements IStockRepository {
	constructor(private prismaService: PrismaService) {}

	async create(stock: StockEntity): Promise<StockEntity> {
		const prismaStock = await this.prismaService.client().stock.create({
			data: PrismaStockMapper.toPrisma(stock),
		})

		return PrismaStockMapper.toDomain(prismaStock)
	}

	async findByProductId(productId: string): Promise<StockEntity | null> {
		const stock = await this.prismaService.client().stock.findUnique({
			where: {
				productId,
			},
		})

		if (!stock) return null

		return PrismaStockMapper.toDomain(stock)
	}

	async decrease(stockId: string, quantity: number): Promise<boolean> {
		const { count } = await this.prismaService.client().stock.updateMany({
			where: {
				id: stockId,
				quantity: {
					gte: quantity,
				},
			},
			data: {
				quantity: {
					decrement: quantity,
				},
			},
		})

		return count === 1
	}

	async increase(stockId: string, quantity: number): Promise<void> {
		await this.prismaService.client().stock.update({
			where: {
				id: stockId,
			},
			data: {
				quantity: {
					increment: quantity,
				},
			},
		})
	}
}
