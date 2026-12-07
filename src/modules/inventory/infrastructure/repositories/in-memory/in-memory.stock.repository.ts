import { ResourceNotFoundError } from '../../../../../common/application/errors/resource-not-found.error.js'
import type { StockEntity } from '../../../domain/entities/stock.entity.js'
import type { IStockRepository } from '../../../domain/repositories/stock.repository.js'

export class InMemoryStockRepository implements IStockRepository {
	public items: StockEntity[] = []

	async create(stock: StockEntity) {
		this.items.push(stock)

		return stock
	}

	async findByProductId(productId: string) {
		const stock = this.items.find((item) => item.productId === productId)

		return stock ?? null
	}

	async increase(stockId: string, quantity: number) {
		const stock = this.items.find((item) => item.id === stockId)

		if (!stock) {
			throw new ResourceNotFoundError()
		}

		stock.increase(quantity)
	}

	async decrease(stockId: string, quantity: number) {
		const stock = this.items.find((item) => item.id === stockId)

		if (!stock || stock.quantity < quantity) {
			return false
		}

		stock.decrease(quantity)

		return true
	}
}
