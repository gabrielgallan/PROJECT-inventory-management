import { Stock as PersistedStock } from '../../../../infrastructure/database/prisma/client/client.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'

export class PrismaStockMapper {
	static toDomain(persisted: PersistedStock): StockEntity {
		return StockEntity.create(
			{
				productId: persisted.productId,
				quantity: persisted.quantity,
				createdAt: persisted.createdAt,
				updatedAt: persisted.updatedAt,
			},
			persisted.id,
		)
	}

	static toPrisma(stock: StockEntity): PersistedStock {
		return {
			id: stock.id,
			productId: stock.productId,
			quantity: stock.quantity,
			createdAt: stock.createdAt,
			updatedAt: stock.updatedAt,
		}
	}
}
