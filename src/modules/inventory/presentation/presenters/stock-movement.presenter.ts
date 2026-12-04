import { StockMovementEntity } from '../../domain/entities/stock-movement.entity.js'
import { StockMovementDto } from '../dto/stock-movement.dto.js'

export class StockMovementsPresenter {
	static toHTTP(movement: StockMovementEntity): StockMovementDto {
		return {
			id: movement.id,
			stockId: movement.stockId,
			orderId: movement.orderId,
			reason: movement.reason,
			type: movement.type,
			quantity: movement.quantity,
			createdAt: movement.createdAt,
		}
	}
}
