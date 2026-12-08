import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { PaginationParams } from '../../../../common/application/types/pagination.js'
import { StockMovementEntity } from '../../domain/entities/stock-movement.entity.js'
import {
	type IStockRepository,
	StockRepository,
} from '../../domain/repositories/stock.repository.js'
import {
	type IStockMovementRepository,
	StockMovementRepository,
} from '../../domain/repositories/stock-movement.repository.js'

export interface ListStockMovementsUseCaseRequest {
	productId: string
	pagination: PaginationParams
}

export interface ListStockMovementsUseCaseResponse {
	stockMovements: StockMovementEntity[]
}

@Injectable()
export class ListStockMovementsUseCase {
	constructor(
		@Inject(StockRepository)
		private stockRepository: IStockRepository,

		@Inject(StockMovementRepository)
		private stockMovementRepository: IStockMovementRepository,
	) {}

	async execute({
		productId,
		pagination,
	}: ListStockMovementsUseCaseRequest): Promise<ListStockMovementsUseCaseResponse> {
		const stock = await this.stockRepository.findByProductId(productId)

		if (!stock) {
			throw new ResourceNotFoundError()
		}

		const stockMovements = await this.stockMovementRepository.findManyByStockId(
			pagination,
			stock.id,
		)

		return {
			stockMovements,
		}
	}
}
