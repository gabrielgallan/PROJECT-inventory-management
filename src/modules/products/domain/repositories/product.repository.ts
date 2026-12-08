import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import type { ProductEntity } from '../entities/product.entity.js'

export interface ProductFilters {
	name?: string
	sku?: string
	description?: string
}

export interface IProductsRepository {
	create(product: ProductEntity): Promise<ProductEntity>
	findOneBySku(sku: string): Promise<ProductEntity | null>
	findOneById(id: string): Promise<ProductEntity | null>
	findManyActive(
		pagination: PaginationParams,
		filters?: ProductFilters,
	): Promise<ProductEntity[]>
	save(product: ProductEntity): Promise<ProductEntity>
}

export const ProductsRepository = Symbol.for('products:IProductRepository')
