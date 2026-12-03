import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../../infrastructure/database/prisma/prisma.service.js'
import { StockEntity } from '../../../domain/entities/stock.entity.js'
import { IStockRepository } from '../../../domain/repositories/stock.repository.js'
import { PrismaStockMapper } from '../../mappers/prisma.stock.mapper.js'

@Injectable()
export class PrismaStockRepository implements IStockRepository {
	constructor(private prismaService: PrismaService) {}

	async create(stock: StockEntity): Promise<StockEntity> {
		const prismaStock = await this.prismaService.stock.create({
			data: PrismaStockMapper.toPrisma(stock),
		})

		return PrismaStockMapper.toDomain(prismaStock)
	}
}
