// import { Inject, Injectable } from '@nestjs/common'
// import { ResourceNotFoundError } from '../../../../common/domain/errors/resource-not-found.error.js'
// import { ProductsService } from '../../../products/application/services/products.service.js'
// import { StockEntity } from '../../domain/entities/stock.entity.js'
// import {
// 	StockMovementEntity,
// 	StockMovementType,
// } from '../../domain/entities/stock-movement.entity.js'
// import {
// 	type IStockRepository,
// 	StockRepository,
// } from '../../domain/repositories/stock.repository.js'
// import {
// 	type IStockMovementRepository,
// 	StockMovementRepository,
// } from '../../domain/repositories/stock-movement.repository.js'
// import { ProductUnavailableError } from './errors/products-unavailable.error.js'

// export interface IncreaseStockUseCaseRequest {
// 	productId: string
// 	quantity: number
// 	reason?: string
// }

// export interface IncreaseStockUseCaseResponse {
// 	stock: StockEntity
// }

// @Injectable()
// export class IncreaseStockUseCase {
// 	constructor(
// 		@Inject(ProductsService)
// 		private productsService: ProductsService,

// 		@Inject(StockRepository)
// 		private stockRepository: IStockRepository,

// 		@Inject(StockMovementRepository)
// 		private stockMovementRepository: IStockMovementRepository,
// 	) {}

// 	async execute({
// 		productId,
// 		quantity,
// 		reason,
// 	}: IncreaseStockUseCaseRequest): Promise<IncreaseStockUseCaseResponse> {
// 		const [product, stock] = await Promise.all([
// 			this.productsService.findById(productId),
// 			this.stockRepository.findByProductId(productId),
// 		])

// 		if (!product || !stock) {
// 			throw new ResourceNotFoundError()
// 		}

// 		if (!product.isActive) {
// 			throw new ProductUnavailableError()
// 		}

// 		stock.increase(quantity)

// 		await this.stockRepository.save(stock)

// 		await this.stockMovementRepository.create(
// 			StockMovementEntity.create({
// 				stockId: stock.id,
// 				quantity,
// 				type: StockMovementType.STOCK_IN,
// 				reason,
// 			}),
// 		)

// 		return {
// 			stock,
// 		}
// 	}
// }
