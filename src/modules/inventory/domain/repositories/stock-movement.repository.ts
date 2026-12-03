import { StockMovementEntity } from '../entities/stock-movement.entity.js'

export interface IStockMovementRepository {
	create(stockMovement: StockMovementEntity): Promise<StockMovementEntity>
}

export const StockMovementRepository = Symbol.for(
	'stockMovement:IStockMovementRepository',
)
