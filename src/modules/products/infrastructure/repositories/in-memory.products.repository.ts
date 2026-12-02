import { ProductEntity } from '../../domain/entities/product.entity.js'
import { IProductsRepository } from '../../domain/repositories/product.repository.js'

export class InMemoryProductsRepository implements IProductsRepository {
	public items: ProductEntity[] = []

	async create(product: ProductEntity) {
		this.items.push(product)

		return product
	}

	async findOneBySku(sku: string) {
		const product = this.items.find((p) => p.sku.toString() === sku)

		return product ?? null
	}

	async findOneById(id: string) {
		const product = this.items.find((p) => p.id === id)

		return product ?? null
	}

	async save(product: ProductEntity) {
		const productIndex = this.items.findIndex((p) => p.id === product.id)

		if (productIndex >= 0) {
			this.items[productIndex] = product
		}

		return this.items[productIndex]
	}
}
