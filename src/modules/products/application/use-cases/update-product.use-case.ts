import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'

interface UpdateProductUseCaseRequest {
	productId: string
	name?: string
	description?: string | null
	price?: number
}

interface UpdateProductUseCaseResponse {
	product: ProductEntity
}

@Injectable()
export class UpdateProductUseCase {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,
	) {}

	async execute({
		productId,
		name,
		description,
		price,
	}: UpdateProductUseCaseRequest): Promise<UpdateProductUseCaseResponse> {
		const product = await this.productsRepository.findOneById(productId)

		if (!product) {
			throw new ResourceNotFoundError()
		}

		if (name !== undefined) product.name = name
		if (description !== undefined) product.description = description
		if (price !== undefined) product.price = price

		await this.productsRepository.save(product)

		return {
			product,
		}
	}
}
