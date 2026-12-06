import { randomUUID } from 'node:crypto'
import { MockUnitOfWork } from '../../../../../test/unit/mocks/mock.unit-of-work.js'
import { ProductUnavailableError } from '../../../../common/domain/errors/product-unavailable.error.js'
import type { IUnitOfWork } from '../../../../common/domain/unit-of-work.js'
import { InsufficientStockError } from '../../../inventory/application/errors/insufficient-stock.error.js'
import { InvalidQuantityInputError } from '../../../inventory/application/errors/invalid-quantity-input.error.js'
import { StockService } from '../../../inventory/application/services/stock.service.js'
import { StockEntity } from '../../../inventory/domain/entities/stock.entity.js'
import { StockMovementType } from '../../../inventory/domain/entities/stock-movement.entity.js'
import { InMemoryStockRepository } from '../../../inventory/infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { InMemoryStockMovementRepository } from '../../../inventory/infrastructure/repositories/in-memory/in-memory.stock-movement.repository.js'
import { ProductsService } from '../../../products/application/services/products.service.js'
import { ProductEntity } from '../../../products/domain/entities/product.entity.js'
import { Sku } from '../../../products/domain/entities/sku.vo.js'
import { InMemoryProductsRepository } from '../../../products/infrastructure/repositories/in-memory.products.repository.js'
import { OrderStatus } from '../../domain/entities/order.entity.js'
import { InMemoryOrdersRepository } from '../../infrastructure/repositories/in-memory.orders.repository.js'
import { EmptyOrderItemsError } from '../errors/empty-order-items.error.js'
import { PlaceOrderUseCase } from './place-order.use-case.js'

let unitOfWork: IUnitOfWork
let stockRepository: InMemoryStockRepository
let stockMovementRepository: InMemoryStockMovementRepository
let productsRepository: InMemoryProductsRepository
let ordersRepository: InMemoryOrdersRepository

let productsService: ProductsService
let stockService: StockService
let sut: PlaceOrderUseCase

describe('[USE CASE] Place order', () => {
	beforeEach(() => {
		unitOfWork = new MockUnitOfWork()
		stockRepository = new InMemoryStockRepository()
		stockMovementRepository = new InMemoryStockMovementRepository()
		productsRepository = new InMemoryProductsRepository()
		ordersRepository = new InMemoryOrdersRepository()

		stockService = new StockService(
			stockRepository,
			stockMovementRepository,
			unitOfWork,
		)

		productsService = new ProductsService(productsRepository)

		sut = new PlaceOrderUseCase(
			stockService,
			productsService,
			ordersRepository,
			unitOfWork,
		)
	})

	async function createProductWithStock({
		sku = 'PRD-1234',
		price = 150_000,
		quantity = 10,
		isActive = true,
	} = {}) {
		const product = ProductEntity.create({
			name: 'Notebook',
			sku: Sku.create(sku),
			price,
			isActive,
		})
		await productsRepository.create(product)

		const stock = StockEntity.create({ productId: product.id, quantity })
		await stockRepository.create(stock)

		return { product, stock }
	}

	it('should place an order with multiple products', async () => {
		const first = await createProductWithStock()
		const second = await createProductWithStock({
			sku: 'PRD-5678',
			price: 2_500,
			quantity: 5,
		})

		const idempotencyKey = randomUUID()

		const { order } = await sut.execute({
			idempotencyKey,
			items: [
				{ productId: first.product.id, quantity: 2 },
				{ productId: second.product.id, quantity: 3 },
			],
		})

		expect(ordersRepository.items).toHaveLength(1)
		expect(ordersRepository.items[0]).toBe(order)
		expect(order.id).toEqual(expect.any(String))
		expect(order.status).toBe(OrderStatus.CONFIRMED)
		expect(order.total).toBe(307_500)
		expect(order.createdAt).toEqual(expect.any(Date))
		expect(order.updatedAt).toEqual(expect.any(Date))
		expect(order.canceledAt).toBeNull()
		expect(order.items).toHaveLength(2)
		expect(order.items[0]).toMatchObject({
			id: expect.any(String),
			productId: first.product.id,
			quantity: 2,
			unitPrice: 150_000,
		})
		expect(order.items[0].subtotal()).toBe(300_000)
		expect(order.items[1]).toMatchObject({
			id: expect.any(String),
			productId: second.product.id,
			quantity: 3,
			unitPrice: 2_500,
		})
		expect(order.items[1].subtotal()).toBe(7_500)
		expect(first.stock.quantity).toBe(8)
		expect(second.stock.quantity).toBe(2)
		expect(stockMovementRepository.items).toHaveLength(2)
		expect(stockMovementRepository.items[0]).toMatchObject({
			stockId: first.stock.id,
			quantity: 2,
			type: StockMovementType.ORDER_PLACED,
			orderId: order.id,
		})
		expect(stockMovementRepository.items[1]).toMatchObject({
			stockId: second.stock.id,
			quantity: 3,
			type: StockMovementType.ORDER_PLACED,
			orderId: order.id,
		})
	})

	it('should reject an order without items before starting a transaction', async () => {
		const executeSpy = vi.spyOn(unitOfWork, 'execute')
		const idempotencyKey = randomUUID()

		await expect(sut.execute({ idempotencyKey, items: [] })).rejects.toThrow(
			EmptyOrderItemsError,
		)

		expect(executeSpy).not.toHaveBeenCalled()
		expect(ordersRepository.items).toHaveLength(0)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should reject an unavailable product', async () => {
		const idempotencyKey = randomUUID()

		await expect(
			sut.execute({
				idempotencyKey,
				items: [{ productId: 'missing-product', quantity: 1 }],
			}),
		).rejects.toThrow(ProductUnavailableError)

		expect(ordersRepository.items).toHaveLength(0)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should reject an inactive product', async () => {
		const idempotencyKey = randomUUID()
		const { product, stock } = await createProductWithStock({ isActive: false })

		await expect(
			sut.execute({
				idempotencyKey,
				items: [{ productId: product.id, quantity: 1 }],
			}),
		).rejects.toThrow(ProductUnavailableError)

		expect(stock.quantity).toBe(10)
		expect(ordersRepository.items).toHaveLength(0)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should reject insufficient stock', async () => {
		const idempotencyKey = randomUUID()
		const { product, stock } = await createProductWithStock({ quantity: 1 })

		await expect(
			sut.execute({
				idempotencyKey,
				items: [{ productId: product.id, quantity: 2 }],
			}),
		).rejects.toThrow(InsufficientStockError)

		expect(stock.quantity).toBe(1)
		expect(ordersRepository.items).toHaveLength(0)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it.each([0, -1, 1.5])(
		'should reject invalid quantity %s',
		async (quantity) => {
			const { product, stock } = await createProductWithStock()

			await expect(
				sut.execute({
					idempotencyKey: randomUUID(),
					items: [{ productId: product.id, quantity }],
				}),
			).rejects.toThrow(InvalidQuantityInputError)

			expect(stock.quantity).toBe(10)
			expect(ordersRepository.items).toHaveLength(0)
			expect(stockMovementRepository.items).toHaveLength(0)
		},
	)

	it('should propagate a stock movement persistence failure', async () => {
		const idempotencyKey = randomUUID()
		const { product } = await createProductWithStock()
		const error = new Error('Stock movement persistence failed')
		vi.spyOn(stockMovementRepository, 'create').mockRejectedValueOnce(error)

		await expect(
			sut.execute({
				idempotencyKey,
				items: [{ productId: product.id, quantity: 1 }],
			}),
		).rejects.toBe(error)

		expect(ordersRepository.items).toHaveLength(0)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should create one order for two or more itentions of order placement, using idempotency key', async () => {
		const { product, stock } = await createProductWithStock()

		const idempotencyKey = randomUUID()
		const initialStockQuantity = stock.quantity

		const firstRequest = await sut.execute({
			idempotencyKey,
			items: [{ productId: product.id, quantity: 2 }],
		})

		const secondRequest = await sut.execute({
			idempotencyKey,
			items: [{ productId: product.id, quantity: 2 }],
		})

		expect(firstRequest.order.id).toBe(secondRequest.order.id)

		expect(ordersRepository.items).toHaveLength(1)
		expect(stockMovementRepository.items).toHaveLength(1)

		const currentProductStock = await stockRepository.findByProductId(
			product.id,
		)

		expect(currentProductStock?.quantity).toBe(initialStockQuantity - 2)
	})
})
