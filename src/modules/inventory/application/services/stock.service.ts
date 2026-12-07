import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import {
	type IUnitOfWork,
	UnitOfWork,
} from '../../../../common/application/unit-of-work.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'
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
import { InsufficientStockError } from '../errors/insufficient-stock.error.js'
import { InvalidQuantityInputError } from '../errors/invalid-quantity-input.error.js'

interface StockChangeInput {
	productId: string
	quantity: number
	reason?: string
}

type DecreaseStockInput = StockChangeInput &
	(
		| { type: StockMovementType.STOCK_OUT; orderId?: never }
		| { type: StockMovementType.ORDER_PLACED; orderId: string }
	)

type IncreaseStockInput = StockChangeInput &
	(
		| { type: StockMovementType.STOCK_IN; orderId?: never }
		| { type: StockMovementType.ORDER_CANCELED; orderId: string }
	)

@Injectable()
export class StockService {
	constructor(
		@Inject(StockRepository)
		private stockRepository: IStockRepository,

		@Inject(StockMovementRepository)
		private stockMovementRepository: IStockMovementRepository,

		@Inject(UnitOfWork)
		private unitOfWork: IUnitOfWork,
	) {}

	async initializeStock(productId: string) {
		await this.stockRepository.create(
			StockEntity.create({
				productId,
			}),
		)
	}

	async decreaseStock({
		productId,
		quantity,
		reason,
		type,
		orderId,
	}: DecreaseStockInput) {
		if (!Number.isInteger(quantity) || quantity <= 0) {
			throw new InvalidQuantityInputError()
		}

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
					orderId: orderId ?? null,
					quantity,
					type,
					reason,
				}),
			)
		})
	}

	async increaseStock({
		productId,
		quantity,
		type,
		reason,
		orderId,
	}: IncreaseStockInput) {
		if (!Number.isInteger(quantity) || quantity <= 0) {
			throw new InvalidQuantityInputError()
		}

		await this.unitOfWork.execute(async () => {
			const stock = await this.stockRepository.findByProductId(productId)

			if (!stock) {
				throw new ResourceNotFoundError()
			}

			await this.stockRepository.increase(stock.id, quantity)

			await this.stockMovementRepository.create(
				StockMovementEntity.create({
					stockId: stock.id,
					orderId: orderId ?? null,
					quantity,
					type,
					reason,
				}),
			)
		})
	}
}
