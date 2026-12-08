import { Inject, Injectable } from '@nestjs/common'
import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import type { ProductEntity } from '../../domain/entities/product.entity.js'
import {
	type IProductsRepository,
	type ProductFilters,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'

export interface ListProductsUseCaseRequest {
	pagination: PaginationParams
	filters?: ProductFilters
}

export interface ListProductsUseCaseResponse {
	products: ProductEntity[]
}

@Injectable()
export class ListProductsUseCase {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,
	) {}

	async execute({
		pagination,
		filters,
	}: ListProductsUseCaseRequest): Promise<ListProductsUseCaseResponse> {
		const { page, limit } = pagination
		if (
			!Number.isSafeInteger(page) ||
			page < 1 ||
			!Number.isSafeInteger(limit) ||
			limit < 1
		) {
			throw new RangeError('Page and limit must be positive integers')
		}

		const products = await this.productsRepository.findManyActive(
			pagination,
			filters,
		)

		return { products }
	}
}
