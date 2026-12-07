import { Inject, Injectable } from '@nestjs/common'
import {
	type IUnitOfWork,
	UnitOfWork,
} from '../../../../common/application/unit-of-work.js'
import { StockService } from '../../../inventory/application/services/stock.service.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'
import { ProductAlreadyRegisteredError } from '../errors/product-already-registered.error.js'

interface CreateProductUseCaseRequest {
	sku: string
	name: string
	description?: string
	price: number
}

interface CreateProductUseCaseResponse {
	product: ProductEntity
}

@Injectable()
export class CreateProductUseCase {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,

		@Inject(StockService)
		private stockService: StockService,

		@Inject(UnitOfWork)
		private unitOfWork: IUnitOfWork,
	) {}

	async execute({
		sku,
		name,
		description,
		price,
	}: CreateProductUseCaseRequest): Promise<CreateProductUseCaseResponse> {
		const productSku = Sku.create(sku)

		return this.unitOfWork.execute(async () => {
			const productWithSameSku = await this.productsRepository.findOneBySku(
				productSku.toString(),
			)

			if (productWithSameSku) {
				throw new ProductAlreadyRegisteredError()
			}

			const product = ProductEntity.create({
				sku: productSku,
				name,
				description,
				price,
			})

			await this.productsRepository.create(product)

			await this.stockService.initializeStock(product.id)

			return {
				product,
			}
		})
	}
}
