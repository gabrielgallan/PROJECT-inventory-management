import { Injectable } from '@nestjs/common'
import { PaginationParams } from '../../../../../common/application/types/pagination.js'
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service.js'
import { StockMovementEntity } from '../../../domain/entities/stock-movement.entity.js'
import { IStockMovementRepository } from '../../../domain/repositories/stock-movement.repository.js'
import { PrismaStockMovementMapper } from '../../mappers/prisma.stock-movement.mapper.js'

@Injectable()
export class PrismaStockMovementRepository implements IStockMovementRepository {
	constructor(private prismaService: PrismaService) {}

	async create(
		stockMovement: StockMovementEntity,
	): Promise<StockMovementEntity> {
		const persisted = await this.prismaService.client().stockMovement.create({
			data: PrismaStockMovementMapper.toPrisma(stockMovement),
		})

		return PrismaStockMovementMapper.toDomain(persisted)
	}

	async findManyByStockId(
		{ page, limit }: PaginationParams,
		stockId: string,
	): Promise<StockMovementEntity[]> {
		const stockMovements = await this.prismaService
			.client()
			.stockMovement.findMany({
				where: {
					stockId,
				},
				orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
				skip: (page - 1) * limit,
				take: limit,
			})

		return stockMovements.map(PrismaStockMovementMapper.toDomain)
	}
}
