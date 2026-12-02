import { ProductEntity } from '../entities/product.entity.js'

export interface IProductsRepository {
	create(product: ProductEntity): Promise<ProductEntity>
	findOneBySku(sku: string): Promise<ProductEntity | null>
	findOneById(id: string): Promise<ProductEntity | null>
	save(product: ProductEntity): Promise<ProductEntity>
}

export const ProductsRepository = Symbol.for('product:IProductRepository')
