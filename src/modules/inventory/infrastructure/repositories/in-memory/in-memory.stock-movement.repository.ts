import type { PaginationParams } from '../../../../../common/application/types/pagination.js'
import type { StockMovementEntity } from '../../../domain/entities/stock-movement.entity.js'
import type { IStockMovementRepository } from '../../../domain/repositories/stock-movement.repository.js'

export class InMemoryStockMovementRepository
	implements IStockMovementRepository
{
	public items: StockMovementEntity[] = []

	async create(stockMovement: StockMovementEntity) {
		this.items.push(stockMovement)

		return stockMovement
	}

	async findManyByStockId({ limit, page }: PaginationParams, stockId: string) {
		const offset = (page - 1) * limit

		return this.items
			.filter((movement) => movement.stockId === stockId)
			.sort(
				(left, right) =>
					left.createdAt.getTime() - right.createdAt.getTime() ||
					left.id.localeCompare(right.id),
			)
			.slice(offset, offset + limit)
	}
}
