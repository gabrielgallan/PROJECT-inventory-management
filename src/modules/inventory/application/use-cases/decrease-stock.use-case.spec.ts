import { MockUnitOfWork } from '../../../../../test/unit/mocks/mock.unit-of-work.js'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { IUnitOfWork } from '../../../../common/application/unit-of-work.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'
import { InMemoryStockRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { InMemoryStockMovementRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock-movement.repository.js'
import { InsufficientStockError } from '../errors/insufficient-stock.error.js'
import { InvalidQuantityInputError } from '../errors/invalid-quantity-input.error.js'
import { StockService } from '../services/stock.service.js'
import { DecreaseStockUseCase } from './decrease-stock.use-case.js'

let sut: DecreaseStockUseCase
let stockService: StockService

let stockRepository: InMemoryStockRepository
let stockMovementRepository: InMemoryStockMovementRepository
let unitOfWork: IUnitOfWork

describe('[USE CASE] Decrease stock', () => {
	beforeEach(() => {
		stockRepository = new InMemoryStockRepository()
		stockMovementRepository = new InMemoryStockMovementRepository()
		unitOfWork = new MockUnitOfWork()
		stockService = new StockService(
			stockRepository,
			stockMovementRepository,
			unitOfWork,
		)

		sut = new DecreaseStockUseCase(stockService)
	})

	it('should decrease a product stock', async () => {
		await stockRepository.create(
			StockEntity.create({
				productId: 'product-1',
				quantity: 10,
			}),
		)

		await sut.execute({
			productId: 'product-1',
			quantity: 2,
		})

		expect(stockRepository.items[0].quantity).toBe(8)
	})

	it('should not decrease stock when quantity is insufficient', async () => {
		await stockRepository.create(
			StockEntity.create({
				productId: 'product-1',
				quantity: 10,
			}),
		)

		await expect(
			sut.execute({
				productId: 'product-1',
				quantity: 12,
			}),
		).rejects.toThrow(InsufficientStockError)

		expect(stockRepository.items[0].quantity).toBe(10)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should prevent overselling under concurrent stock deductions', async () => {
		await stockRepository.create(
			StockEntity.create({
				productId: 'product-1',
				quantity: 10,
			}),
		)

		const results = await Promise.allSettled([
			sut.execute({ productId: 'product-1', quantity: 7 }),
			sut.execute({ productId: 'product-1', quantity: 7 }),
		])

		const fulfilled = results.filter((result) => result.status === 'fulfilled')

		const rejected = results.filter((result) => result.status === 'rejected')

		expect(fulfilled).toHaveLength(1)
		expect(rejected).toHaveLength(1)
		expect(rejected[0].reason).toBeInstanceOf(InsufficientStockError)

		expect(stockRepository.items[0].quantity).toBe(3)
		expect(stockMovementRepository.items).toHaveLength(1)
	})

	it('should maintain stock consistency under high contention', async () => {
		await stockRepository.create(
			StockEntity.create({
				productId: 'product-1',
				quantity: 10,
			}),
		)

		const results = await Promise.allSettled(
			Array.from({ length: 100 }, () =>
				sut.execute({
					productId: 'product-1',
					quantity: 1,
				}),
			),
		)

		const fulfilled = results.filter((result) => result.status === 'fulfilled')

		const rejected = results.filter((result) => result.status === 'rejected')

		expect(fulfilled).toHaveLength(10)
		expect(rejected).toHaveLength(90)

		for (const result of rejected) {
			expect(result.reason).toBeInstanceOf(InsufficientStockError)
		}

		expect(stockRepository.items[0].quantity).toBe(0)
		expect(stockMovementRepository.items).toHaveLength(10)
	})

	it('should not decrease stock with a invalid quantity input', async () => {
		await expect(
			sut.execute({ productId: 'non-existent-stock', quantity: 10 }),
		).rejects.toThrow(ResourceNotFoundError)
	})

	it('should not decrease a non-existent stock', async () => {
		await stockRepository.create(
			StockEntity.create({
				productId: 'product-1',
				quantity: 10,
			}),
		)

		await expect(
			sut.execute({ productId: 'product-1', quantity: 10.5 }),
		).rejects.toThrow(InvalidQuantityInputError)

		await expect(
			sut.execute({ productId: 'product-1', quantity: -5 }),
		).rejects.toThrow(InvalidQuantityInputError)
	})
})
