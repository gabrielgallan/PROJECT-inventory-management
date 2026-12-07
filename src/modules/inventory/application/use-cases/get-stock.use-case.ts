import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'
import {
	type IStockRepository,
	StockRepository,
} from '../../domain/repositories/stock.repository.js'

export interface GetStockUseCaseRequest {
	productId: string
}

export interface GetStockUseCaseResponse {
	stock: StockEntity
}

@Injectable()
export class GetStockUseCase {
	constructor(
		@Inject(StockRepository)
		private stockRepository: IStockRepository,
	) {}

	async execute({
		productId,
	}: GetStockUseCaseRequest): Promise<GetStockUseCaseResponse> {
		const stock = await this.stockRepository.findByProductId(productId)

		if (!stock) {
			throw new ResourceNotFoundError()
		}

		return {
			stock,
		}
	}
}
