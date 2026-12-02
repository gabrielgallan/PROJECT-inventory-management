import { Inject, Injectable } from '@nestjs/common'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'
import { ProductAlreadyRegisteredError } from './errors/product-already-registered.error.js'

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
	) {}

	async execute({
		sku,
		name,
		description,
		price,
	}: CreateProductUseCaseRequest): Promise<CreateProductUseCaseResponse> {
		const productWithSameSku = await this.productsRepository.findOneBySku(
			Sku.create(sku).toString(),
		)

		if (productWithSameSku) {
			throw new ProductAlreadyRegisteredError()
		}

		const product = ProductEntity.create({
			sku: Sku.create(sku),
			name,
			description,
			price,
		})

		await this.productsRepository.create(product)

		return {
			product,
		}
	}
}
