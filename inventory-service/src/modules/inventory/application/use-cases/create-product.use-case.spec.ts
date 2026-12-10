import { MockUnitOfWork } from '../../../../../test/unit/mocks/mock.unit-of-work.js'
import { IUnitOfWork } from '../../../../common/core/unit-of-work.js'
import { StockService } from '../../../inventory/application/services/stock.service.js'
import { InMemoryStockRepository } from '../../../inventory/infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { InMemoryStockMovementRepository } from '../../../inventory/infrastructure/repositories/in-memory/in-memory.stock-movement.repository.js'
import { InMemoryProductsRepository } from '../../infrastructure/repositories/in-memory/in-memory.products.repository.js'
import { ProductAlreadyRegisteredError } from '../errors/product-already-registered.error.js'
import { CreateProductUseCase } from './create-product.use-case.js'

let productsRepository: InMemoryProductsRepository
let stockRepository: InMemoryStockRepository
let stockMovementRepository: InMemoryStockMovementRepository
let unitOfWork: IUnitOfWork
let sut: CreateProductUseCase

describe('[USE CASE] Create product', () => {
	beforeEach(() => {
		productsRepository = new InMemoryProductsRepository()
		stockRepository = new InMemoryStockRepository()
		stockMovementRepository = new InMemoryStockMovementRepository()
		unitOfWork = new MockUnitOfWork()

		const stockService = new StockService(
			stockRepository,
			stockMovementRepository,
			unitOfWork,
		)

		sut = new CreateProductUseCase(productsRepository, stockService, unitOfWork)
	})

	it('should be able to create a product', async () => {
		const { product } = await sut.execute({
			name: 'Notebook ASUS Zenbook',
			sku: 'PRD-1234',
			price: 150_000,
			description:
				'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
		})

		expect(product.id).toBeTypeOf('string')
		expect(product.name).toBe('Notebook ASUS Zenbook')
		expect(product.description).toBe(
			'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
		)
		expect(product.sku.toString()).toBe('PRD-1234')
		expect(product.price).toBe(150_000)
		expect(product.createdAt).toEqual(expect.any(Date))
		expect(product.updatedAt).toEqual(expect.any(Date))

		const stock = await stockRepository.findByProductId(product.id)

		expect(stock).not.toBeNull()
		expect(stock?.quantity).toBe(0)
		expect(stockRepository.items).toHaveLength(1)
	})

	it("should'n be able to create a product with a SKU already registered", async () => {
		await sut.execute({
			name: 'Notebook ASUS Zenbook',
			sku: 'PRD-1234',
			price: 150_000,
		})

		await expect(
			sut.execute({
				name: 'Notebook ASUS Zenbook',
				sku: 'PRD-1234',
				price: 150_000,
			}),
		).rejects.toThrow(ProductAlreadyRegisteredError)

		expect(stockRepository.items).toHaveLength(1)
	})
})
