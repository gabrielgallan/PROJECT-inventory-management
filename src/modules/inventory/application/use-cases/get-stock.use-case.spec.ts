import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'
import { InMemoryStockRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { GetStockUseCase } from './get-stock.use-case.js'

let sut: GetStockUseCase
let stockRepository: InMemoryStockRepository

describe('[USE CASE] Get stock', () => {
	beforeEach(() => {
		stockRepository = new InMemoryStockRepository()
		sut = new GetStockUseCase(stockRepository)
	})

	it('should return the stock for a product', async () => {
		const stock = await stockRepository.create(
			StockEntity.create({ productId: 'product-1', quantity: 10 }),
		)

		const result = await sut.execute({ productId: 'product-1' })

		expect(result.stock).toBe(stock)
	})

	it('should reject a product without stock', async () => {
		await expect(sut.execute({ productId: 'missing' })).rejects.toThrow(
			ResourceNotFoundError,
		)
	})
})
