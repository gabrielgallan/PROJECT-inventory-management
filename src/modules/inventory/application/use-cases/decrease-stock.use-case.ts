import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/domain/errors/resource-not-found.error.js'
import {
	type IUnitOfWork,
	UnitOfWork,
} from '../../../../common/domain/unit-of-work.js'
import {
	StockMovementEntity,
	StockMovementType,
} from '../../domain/entities/stock-movement.entity.js'
import {
	type IStockRepository,
	StockRepository,
} from '../../domain/repositories/stock.repository.js'
import {
	type IStockMovementRepository,
	StockMovementRepository,
} from '../../domain/repositories/stock-movement.repository.js'
import { InsufficientStockError } from './errors/insufficient-stock.error.js'

interface DecreaseStockUseCaseRequest {
	productId: string
	quantity: number
	reason?: string
}

@Injectable()
export class DecreaseStockUseCase {
	constructor(
		@Inject(StockRepository)
		private stockRepository: IStockRepository,

		@Inject(StockMovementRepository)
		private stockMovementRepository: IStockMovementRepository,

		@Inject(UnitOfWork)
		private unitOfWork: IUnitOfWork,
	) {}

	async execute({
		productId,
		quantity,
		reason,
	}: DecreaseStockUseCaseRequest): Promise<void> {
		await this.unitOfWork.execute(async () => {
			const stock = await this.stockRepository.findByProductId(productId)

			if (!stock) {
				throw new ResourceNotFoundError()
			}

			const success = await this.stockRepository.decrease(stock.id, quantity)

			if (!success) {
				throw new InsufficientStockError()
			}

			await this.stockMovementRepository.create(
				StockMovementEntity.create({
					stockId: stock.id,
					quantity,
					type: StockMovementType.STOCK_OUT,
					reason,
				}),
			)
		})
	}
}
