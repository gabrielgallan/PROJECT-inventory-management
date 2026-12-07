import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'
import {
	StockMovementEntity,
	StockMovementType,
} from '../../domain/entities/stock-movement.entity.js'
import { InMemoryStockRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { InMemoryStockMovementRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock-movement.repository.js'
import { ListStockMovementsUseCase } from './list-stock-movements.use-case.js'

let sut: ListStockMovementsUseCase
let stockRepository: InMemoryStockRepository
let stockMovementRepository: InMemoryStockMovementRepository

describe('[USE CASE] List stock movements', () => {
	beforeEach(() => {
		stockRepository = new InMemoryStockRepository()
		stockMovementRepository = new InMemoryStockMovementRepository()
		sut = new ListStockMovementsUseCase(
			stockRepository,
			stockMovementRepository,
		)
	})

	it('should return a page of movements for the requested product stock', async () => {
		const stock = await stockRepository.create(
			StockEntity.create({ productId: 'product-1' }),
		)
		const otherStock = await stockRepository.create(
			StockEntity.create({ productId: 'product-2' }),
		)

		const secondMovement = await stockMovementRepository.create(
			StockMovementEntity.create({
				stockId: stock.id,
				type: StockMovementType.STOCK_OUT,
				quantity: 2,
				createdAt: new Date('2025-01-03T00:00:00Z'),
			}),
		)
		await stockMovementRepository.create(
			StockMovementEntity.create({
				stockId: otherStock.id,
				type: StockMovementType.STOCK_IN,
				quantity: 5,
				createdAt: new Date('2025-01-02T00:00:00Z'),
			}),
		)
		await stockMovementRepository.create(
			StockMovementEntity.create({
				stockId: stock.id,
				type: StockMovementType.STOCK_IN,
				quantity: 10,
				createdAt: new Date('2025-01-01T00:00:00Z'),
			}),
		)

		const result = await sut.execute({
			productId: 'product-1',
			pagination: { page: 2, limit: 1 },
		})

		expect(result.stockMovements).toEqual([secondMovement])
	})

	it('should reject a product without stock', async () => {
		await expect(
			sut.execute({
				productId: 'missing',
				pagination: { page: 1, limit: 10 },
			}),
		).rejects.toThrow(ResourceNotFoundError)
	})
})
