import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import type { ProductEntity } from '../../domain/entities/product.entity.js'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'

export interface DeactivateProductUseCaseRequest {
	productId: string
}

export interface DeactivateProductUseCaseResponse {
	product: ProductEntity
}

@Injectable()
export class DeactivateProductUseCase {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,
	) {}

	async execute({
		productId,
	}: DeactivateProductUseCaseRequest): Promise<DeactivateProductUseCaseResponse> {
		const product = await this.productsRepository.findOneById(productId)

		if (!product) {
			throw new ResourceNotFoundError()
		}

		if (product.isActive !== false) {
			product.deactivate()
			await this.productsRepository.save(product)
		}

		return { product }
	}
}
