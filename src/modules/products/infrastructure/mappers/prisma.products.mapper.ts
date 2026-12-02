import { Product as PersistedProduct } from '../../../../infrastructure/database/prisma/client/client.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'

export class PrismaProductsMapper {
	static toDomain(persisted: PersistedProduct): ProductEntity {
		return ProductEntity.create(
			{
				name: persisted.name,
				description: persisted.description,
				isActive: persisted.isActive,
				price: persisted.price,
				sku: Sku.create(persisted.sku),
				createdAt: persisted.createdAt,
				updatedAt: persisted.updatedAt,
			},
			persisted.id,
		)
	}

	static toPrisma(product: ProductEntity): PersistedProduct {
		return {
			id: product.id,
			name: product.name,
			sku: product.sku.toString(),
			description: product.description,
			price: product.price,
			isActive: product.isActive,
			createdAt: product.createdAt,
			updatedAt: product.updatedAt,
		}
	}
}
