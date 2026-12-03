import { StockMovement as PersistedStockMovement } from '../../../../infrastructure/database/prisma/client/client.js'
import {
	StockMovementEntity,
	StockMovementType,
} from '../../domain/entities/stock-movement.entity.js'

export class PrismaStockMovementMapper {
	static toDomain(persisted: PersistedStockMovement): StockMovementEntity {
		return StockMovementEntity.create(
			{
				stockId: persisted.stockId,
				orderId: persisted.orderId,
				type: persisted.type as StockMovementType,
				quantity: persisted.quantity,
				reason: persisted.reason,
				createdAt: persisted.createdAt,
			},
			persisted.id,
		)
	}

	static toPrisma(movement: StockMovementEntity): PersistedStockMovement {
		return {
			id: movement.id,
			stockId: movement.stockId,
			orderId: movement.orderId,
			type: movement.type,
			quantity: movement.quantity,
			reason: movement.reason,
			createdAt: movement.createdAt,
		}
	}
}
