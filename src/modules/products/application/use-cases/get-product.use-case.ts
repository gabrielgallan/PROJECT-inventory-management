import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import type { ProductEntity } from '../../domain/entities/product.entity.js'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'

export interface GetProductUseCaseRequest {
	productId: string
}

export interface GetProductUseCaseResponse {
	product: ProductEntity
}

@Injectable()
export class GetProductUseCase {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,
	) {}

	async execute({
		productId,
	}: GetProductUseCaseRequest): Promise<GetProductUseCaseResponse> {
		const product = await this.productsRepository.findOneById(productId)

		if (!product) {
			throw new ResourceNotFoundError()
		}

		return { product }
	}
}
