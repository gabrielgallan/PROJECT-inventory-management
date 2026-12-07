import { MockUnitOfWork } from '../../../../../test/unit/mocks/mock.unit-of-work.js'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import { IUnitOfWork } from '../../../../common/application/unit-of-work.js'
import { StockEntity } from '../../domain/entities/stock.entity.js'
import { InMemoryStockRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { InMemoryStockMovementRepository } from '../../infrastructure/repositories/in-memory/in-memory.stock-movement.repository.js'
import { StockService } from '../services/stock.service.js'
import { IncreaseStockUseCase } from './increase-stock.use-case.js'

let sut: IncreaseStockUseCase
let stockRepository: InMemoryStockRepository
let stockMovementRepository: InMemoryStockMovementRepository
let unitOfWork: IUnitOfWork

describe('[USE CASE] Increase stock', () => {
	beforeEach(() => {
		stockRepository = new InMemoryStockRepository()
		stockMovementRepository = new InMemoryStockMovementRepository()
		unitOfWork = new MockUnitOfWork()

		const stockService = new StockService(
			stockRepository,
			stockMovementRepository,
			unitOfWork,
		)

		sut = new IncreaseStockUseCase(stockService)
	})

	it('should increase a product stock', async () => {
		await stockRepository.create(
			StockEntity.create({
				productId: 'product-1',
			}),
		)

		expect(stockRepository.items[0].quantity).toBe(0)

		await sut.execute({
			productId: 'product-1',
			quantity: 5,
		})

		expect(stockRepository.items[0].quantity).toBe(5)
	})

	it('should not increase a non-existent stock', async () => {
		await expect(
			sut.execute({ productId: 'non-existent-stock', quantity: 10 }),
		).rejects.toThrow(ResourceNotFoundError)
	})
})
