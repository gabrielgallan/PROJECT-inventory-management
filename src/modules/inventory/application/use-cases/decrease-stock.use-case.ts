import { Inject, Injectable } from '@nestjs/common'
import { StockMovementType } from '../../domain/entities/stock-movement.entity.js'

import { StockService } from '../services/stock.service.js'

interface DecreaseStockUseCaseRequest {
	productId: string
	quantity: number
	reason?: string
}

@Injectable()
export class DecreaseStockUseCase {
	constructor(
		@Inject(StockService)
		private stockService: StockService,
	) {}

	async execute({
		productId,
		quantity,
		reason,
	}: DecreaseStockUseCaseRequest): Promise<void> {
		return this.stockService.decreaseStock({
			productId,
			quantity,
			reason,
			type: StockMovementType.STOCK_OUT,
		})
	}
}
