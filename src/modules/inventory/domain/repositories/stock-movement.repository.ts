import { PaginationParams } from '../../../../common/core/types/pagination.js'
import { StockMovementEntity } from '../entities/stock-movement.entity.js'

export interface IStockMovementRepository {
	create(stockMovement: StockMovementEntity): Promise<StockMovementEntity>
	findManyByStockId(
		pagination: PaginationParams,
		stockId: string,
	): Promise<StockMovementEntity[]>
}

export const StockMovementRepository = Symbol.for(
	'inventory:IStockMovementRepository',
)
