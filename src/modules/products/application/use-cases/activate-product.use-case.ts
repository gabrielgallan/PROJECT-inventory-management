import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import type { ProductEntity } from '../../domain/entities/product.entity.js'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'

export interface ActivateProductUseCaseRequest {
	productId: string
}

export interface ActivateProductUseCaseResponse {
	product: ProductEntity
}

@Injectable()
export class ActivateProductUseCase {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,
	) {}

	async execute({
		productId,
	}: ActivateProductUseCaseRequest): Promise<ActivateProductUseCaseResponse> {
		const product = await this.productsRepository.findOneById(productId)

		if (!product) {
			throw new ResourceNotFoundError()
		}

		if (product.isActive !== true) {
			product.activate()
			await this.productsRepository.save(product)
		}

		return { product }
	}
}
