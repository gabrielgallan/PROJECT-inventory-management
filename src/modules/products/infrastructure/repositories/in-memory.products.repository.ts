import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import type { ProductEntity } from '../../domain/entities/product.entity.js'
import type {
	IProductsRepository,
	ProductFilters,
} from '../../domain/repositories/product.repository.js'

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

	async findManyActive(
		{ limit, page }: PaginationParams,
		filters: ProductFilters = {},
	) {
		const name = filters.name?.toLowerCase()
		const sku = filters.sku?.toLowerCase()
		const description = filters.description?.toLowerCase()
		const offset = (page - 1) * limit

		return this.items
			.filter(
				(product) =>
					product.isActive &&
					(name === undefined || product.name.toLowerCase().includes(name)) &&
					(sku === undefined ||
						product.sku.toString().toLowerCase().includes(sku)) &&
					(description === undefined ||
						product.description?.toLowerCase().includes(description)),
			)
			.sort(
				(left, right) =>
					left.createdAt.getTime() - right.createdAt.getTime() ||
					left.id.localeCompare(right.id),
			)
			.slice(offset, offset + limit)
	}
}
