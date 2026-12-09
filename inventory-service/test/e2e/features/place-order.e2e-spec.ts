import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import {
	CacheService,
	type ICacheService,
} from '../../../src/infrastructure/cache/cache.interface.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import type { OrderDto } from '../../../src/modules/orders/presentation/dto/order.dto.js'
import type { PlaceOrderDto } from '../../../src/modules/orders/presentation/dto/place-order.dto.js'
import type { CreateProductDto } from '../../../src/modules/products/presentation/dto/create-product.dto.js'
import type { ProductDto } from '../../../src/modules/products/presentation/dto/product.dto.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { clearOrderIdempotencyCache } from '../helpers/cache.helper.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[POST] /v1/orders', () => {
	let app: INestApplication
	let prisma: PrismaService
	let cache: ICacheService
	let dsl: DSL

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile()

		app = moduleRef.createNestApplication()
		dsl = createDSL(app)
		prisma = moduleRef.get(PrismaService)
		cache = moduleRef.get<ICacheService>(CacheService)

		await app.init()
	})

	beforeEach(async () => {
		await databaseTestsHelper.cleanupDatabase(prisma)
	})

	afterAll(async () => {
		await databaseTestsHelper.cleanupDatabase(prisma)
		await app.close()
	})

	async function createProductWithStock(
		createProductDto: CreateProductDto,
		quantity: number,
	): Promise<ProductDto> {
		const { body: product } = await dsl.products
			.createProduct(createProductDto)
			.expect(201)

		await dsl.stocks.increaseStock(product.id, { quantity }).expect(204)

		return product
	}

	async function expectNoOrderCreated() {
		expect(await prisma.order.count()).toBe(0)
		expect(await prisma.orderItem.count()).toBe(0)
		expect(
			await prisma.stockMovement.count({ where: { type: 'ORDER_PLACED' } }),
		).toBe(0)
	}

	it('201: should place an order with multiple products and deduct their stock', async () => {
		const notebook = await createProductWithStock(
			{ name: 'Notebook ASUS', sku: 'NOTE-001', price: 150_000 },
			10,
		)
		const monitor = await createProductWithStock(
			{ name: 'Monitor LG', sku: 'MON-001', price: 89_900 },
			5,
		)
		const keyboard = await createProductWithStock(
			{ name: 'Keyboard Logitech', sku: 'KEY-001', price: 12_000 },
			3,
		)
		const items = [
			{ productId: notebook.id, quantity: 2, unitPrice: notebook.price },
			{ productId: monitor.id, quantity: 1, unitPrice: monitor.price },
			{ productId: keyboard.id, quantity: 3, unitPrice: keyboard.price },
		]

		const response = await dsl.orders
			.placeOrder({
				items: items.map(({ productId, quantity }) => ({
					productId,
					quantity,
				})),
			})
			.expect(201)
		const order: OrderDto = response.body

		expect(order).toEqual({
			id: expect.any(String),
			status: 'CONFIRMED',
			total: 425_900,
			items: expect.arrayContaining(
				items.map((item) => ({ id: expect.any(String), ...item })),
			),
			createdAt: expect.any(String),
			updatedAt: expect.any(String),
			canceledAt: null,
		})
		expect(order.items).toHaveLength(3)

		const persistedOrder = await prisma.order.findUniqueOrThrow({
			where: { id: order.id },
			include: { items: true },
		})
		expect(persistedOrder).toMatchObject({
			status: 'CONFIRMED',
			total: 425_900,
			canceledAt: null,
		})
		expect(persistedOrder.items).toHaveLength(3)
		expect(persistedOrder.items).toEqual(
			expect.arrayContaining(
				order.items.map((item) => ({ ...item, orderId: order.id })),
			),
		)
		expect(await prisma.order.count()).toBe(1)

		for (const [productId, remainingQuantity, orderedQuantity] of [
			[notebook.id, 8, 2],
			[monitor.id, 4, 1],
			[keyboard.id, 0, 3],
		] as const) {
			const stock = await prisma.stock.findUniqueOrThrow({
				where: { productId },
				include: { stockMovements: true },
			})
			expect(stock.quantity).toBe(remainingQuantity)
			const orderMovements = stock.stockMovements.filter(
				(movement) => movement.type === 'ORDER_PLACED',
			)
			expect(orderMovements).toHaveLength(1)
			expect(orderMovements[0]).toMatchObject({
				stockId: stock.id,
				orderId: order.id,
				quantity: orderedQuantity,
			})
		}

		const retrievedOrder = await dsl.orders.getOrder(order.id).expect(200)
		expect(retrievedOrder.body).toMatchObject({
			id: order.id,
			status: order.status,
			total: order.total,
		})
		expect(retrievedOrder.body.items).toEqual(
			expect.arrayContaining(order.items),
		)
	})

	it('[IDEMPOTENCY] should replay an order through cache and database without deducting stock again', async () => {
		const product = await createProductWithStock(
			{ name: 'Monitor LG', sku: 'MON-IDEMPOTENCY-001', price: 89_900 },
			10,
		)
		const input = { items: [{ productId: product.id, quantity: 2 }] }
		const idempotencyKey = randomUUID()
		const options = { idempotencyKey }

		try {
			const first = await dsl.orders.placeOrder(input, options).expect(201)
			expect(
				await cache.get(`idempotency:POST:/v1/orders:${idempotencyKey}`),
			).not.toBeNull()
			const cached = await dsl.orders.placeOrder(input, options).expect(201)
			expect(cached.body).toEqual(first.body)

			await clearOrderIdempotencyCache(cache, idempotencyKey)

			const recovered = await dsl.orders.placeOrder(input, options).expect(201)
			expect(recovered.body).toEqual(first.body)
			expect(await prisma.order.count()).toBe(1)
			expect(await prisma.orderItem.count()).toBe(1)
			expect(
				await prisma.order.findUniqueOrThrow({ where: { idempotencyKey } }),
			).toMatchObject({ id: first.body.id })

			const stock = await prisma.stock.findUniqueOrThrow({
				where: { productId: product.id },
				include: { stockMovements: { where: { type: 'ORDER_PLACED' } } },
			})
			expect(stock.quantity).toBe(8)
			expect(stock.stockMovements).toHaveLength(1)
			expect(stock.stockMovements[0]).toMatchObject({
				orderId: first.body.id,
				quantity: 2,
			})
		} finally {
			await clearOrderIdempotencyCache(cache, idempotencyKey)
		}
	})

	it('[CONCURRENCY] should allow only one order for the last unit', async () => {
		const product = await createProductWithStock(
			{ name: 'Monitor LG', sku: 'MON-LAST-001', price: 89_900 },
			1,
		)
		const input = { items: [{ productId: product.id, quantity: 1 }] }
		const [first, second] = await Promise.all([
			dsl.orders.placeOrder(input, { idempotencyKey: randomUUID() }),
			dsl.orders.placeOrder(input, { idempotencyKey: randomUUID() }),
		])
		const [created, rejected] =
			first.status === 201 ? [first, second] : [second, first]

		expect([created.status, rejected.status]).toEqual([201, 409])
		expect(rejected.body).toMatchObject({
			message: 'Insufficient stock quantity!',
		})

		expect(await prisma.order.count()).toBe(1)
		const order = await prisma.order.findUniqueOrThrow({
			where: { id: created.body.id },
			include: { items: true },
		})
		expect(order.status).toBe('CONFIRMED')
		expect(order.items).toHaveLength(1)
		expect(order.items[0]).toMatchObject({ productId: product.id, quantity: 1 })

		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: { where: { type: 'ORDER_PLACED' } } },
		})
		expect(stock.quantity).toBe(0)
		expect(stock.stockMovements).toHaveLength(1)
		expect(stock.stockMovements[0]).toMatchObject({
			quantity: 1,
			orderId: order.id,
		})

		const movements = await dsl.stocks
			.listStockMovements(product.id)
			.expect(200)
		expect(movements.body).toContainEqual(
			expect.objectContaining({ type: 'ORDER_PLACED', orderId: order.id }),
		)
	})

	it('400: should reject an order without items', async () => {
		const response = await dsl.orders.placeOrder({ items: [] }).expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: ['items'] }),
			]),
		})
		await expectNoOrderCreated()
	})

	it('400: should reject an invalid item quantity without changing stock', async () => {
		const product = await createProductWithStock(
			{ name: 'Monitor LG', sku: 'MON-001', price: 89_900 },
			5,
		)
		const stockBefore = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})

		const response = await dsl.orders
			.placeOrder({ items: [{ productId: product.id, quantity: 0 }] })
			.expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: ['items', 0, 'quantity'] }),
			]),
		})
		const stockAfter = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})
		expect(stockAfter).toEqual(stockBefore)
		await expectNoOrderCreated()
	})

	it('400: should reject an invalid product UUID', async () => {
		// Intentionally send an invalid identifier to exercise HTTP validation.
		const input: PlaceOrderDto = {
			items: [{ productId: 'invalid-uuid', quantity: 1 }],
		}
		const response = await dsl.orders.placeOrder(input).expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: ['items', 0, 'productId'] }),
			]),
		})
		await expectNoOrderCreated()
	})

	it('404: should reject a product without a stock record', async () => {
		const { body: product } = await dsl.products
			.createProduct({ name: 'Monitor LG', sku: 'MON-001', price: 89_900 })
			.expect(201)
		await prisma.stock.delete({ where: { productId: product.id } })

		const response = await dsl.orders
			.placeOrder({ items: [{ productId: product.id, quantity: 1 }] })
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
		await expectNoOrderCreated()
	})

	it('409: should reject a missing product', async () => {
		const response = await dsl.orders
			.placeOrder({ items: [{ productId: randomUUID(), quantity: 1 }] })
			.expect(409)

		expect(response.body).toMatchObject({
			statusCode: 409,
			message: 'Product is unavailable!',
		})
		await expectNoOrderCreated()
	})

	it('409: should reject an inactive product without changing stock', async () => {
		const product = await createProductWithStock(
			{ name: 'Monitor LG', sku: 'MON-001', price: 89_900 },
			5,
		)
		await dsl.products.deactivateProduct(product.id).expect(200)
		const stockBefore = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})

		const response = await dsl.orders
			.placeOrder({ items: [{ productId: product.id, quantity: 1 }] })
			.expect(409)

		expect(response.body).toMatchObject({
			statusCode: 409,
			message: 'Product is unavailable!',
		})
		const stockAfter = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})
		expect(stockAfter).toEqual(stockBefore)
		await expectNoOrderCreated()
	})

	it('409: should roll back all stock deductions when an item has insufficient stock', async () => {
		const notebook = await createProductWithStock(
			{ name: 'Notebook ASUS', sku: 'NOTE-001', price: 150_000 },
			10,
		)
		const monitor = await createProductWithStock(
			{ name: 'Monitor LG', sku: 'MON-001', price: 89_900 },
			1,
		)
		const stocksBefore = await prisma.stock.findMany({
			include: { stockMovements: true },
			orderBy: { id: 'asc' },
		})

		const response = await dsl.orders
			.placeOrder({
				items: [
					{ productId: notebook.id, quantity: 2 },
					{ productId: monitor.id, quantity: 2 },
				],
			})
			.expect(409)

		expect(response.body).toMatchObject({
			statusCode: 409,
			message: 'Insufficient stock quantity!',
		})
		const stocksAfter = await prisma.stock.findMany({
			include: { stockMovements: true },
			orderBy: { id: 'asc' },
		})
		expect(stocksAfter).toEqual(stocksBefore)
		await expectNoOrderCreated()
	})
})
