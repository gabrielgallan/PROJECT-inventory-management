import { Inject, Injectable } from '@nestjs/common'
import { StockMovementType } from '../../domain/entities/stock-movement.entity.js'
import { StockService } from '../services/stock.service.js'

export interface IncreaseStockUseCaseRequest {
	productId: string
	quantity: number
	reason?: string
}

@Injectable()
export class IncreaseStockUseCase {
	constructor(
		@Inject(StockService)
		private stockService: StockService,
	) {}

	async execute({
		productId,
		quantity,
		reason,
	}: IncreaseStockUseCaseRequest): Promise<void> {
		return this.stockService.increaseStock({
			productId,
			quantity,
			reason,
			type: StockMovementType.STOCK_IN,
		})
	}
}
