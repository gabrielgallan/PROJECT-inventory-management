import { Inject, Injectable } from '@nestjs/common'
import { StockEntity } from '../../domain/entities/stock.entity.js'
import {
	type IStockRepository,
	StockRepository,
} from '../../domain/repositories/stock.repository.js'

@Injectable()
export class StockService {
	constructor(
		@Inject(StockRepository)
		private stockRepository: IStockRepository,
	) {}

	async initializeStock(productId: string) {
		await this.stockRepository.create(
			StockEntity.create({
				productId,
			}),
		)
	}
}
