import { ProductEntity } from '../../domain/entities/product.entity.js'
import { ProductDto } from '../dto/product.dto.js'

export class ProductsPresenter {
	static toHTTP(product: ProductEntity): ProductDto {
		return {
			id: product.id,
			sku: product.sku.toString(),
			name: product.name,
			description: product.description,
			price: product.price,
			isActive: product.isActive,
			createdAt: product.createdAt,
			updatedAt: product.updatedAt,
		}
	}
}
