import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import type { DecreaseStockDto } from '../../../src/modules/inventory/presentation/dto/decrease-stock.dto.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[POST] /v1/stocks/:productId/decrease', () => {
	let app: INestApplication
	let prisma: PrismaService
	let dsl: DSL

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile()

		app = moduleRef.createNestApplication()
		dsl = createDSL(app)
		prisma = moduleRef.get(PrismaService)

		await app.init()
	})

	beforeEach(async () => {
		await databaseTestsHelper.cleanupDatabase(prisma)
	})

	afterAll(async () => {
		await databaseTestsHelper.cleanupDatabase(prisma)
		await app.close()
	})

	it('204: should decrease a product stock and persist its movement', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		await dsl.stocks.increaseStock(product.id, { quantity: 15 }).expect(204)

		await dsl.stocks
			.decreaseStock(product.id, { quantity: 10, reason: 'Damaged items' })
			.expect(204)

		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})

		expect(stock.quantity).toBe(5)
		expect(stock.stockMovements).toHaveLength(2)
		expect(stock.stockMovements).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					stockId: stock.id,
					type: 'STOCK_OUT',
					quantity: 10,
					reason: 'Damaged items',
					orderId: null,
				}),
			]),
		)
	})

	it('400: should reject an invalid product UUID', async () => {
		const response = await dsl.stocks
			.decreaseStock('invalid-uuid', { quantity: 10 })
			.expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			message: 'Validation failed (uuid is expected)',
		})
		expect(await prisma.stockMovement.count()).toBe(0)
	})

	it.each([
		{ scenario: 'missing quantity', input: {}, field: 'quantity' },
		{
			scenario: 'fractional quantity',
			input: { quantity: 1.5 },
			field: 'quantity',
		},
		{ scenario: 'text quantity', input: { quantity: '10' }, field: 'quantity' },
		{
			scenario: 'invalid reason',
			input: { quantity: 10, reason: 123 },
			field: 'reason',
		},
	])(
		'400: should reject $scenario without changing stock',
		async ({ input, field }) => {
			const { body: product } = await dsl.products
				.createProduct({
					name: 'Monitor LG',
					description: 'Full HD',
					price: 89900,
					sku: 'PRD-9876',
				})
				.expect(201)

			await dsl.stocks.increaseStock(product.id, { quantity: 15 }).expect(204)

			const before = await prisma.stock.findUniqueOrThrow({
				where: { productId: product.id },
				include: { stockMovements: true },
			})

			// Intentionally bypass the DTO type to exercise HTTP validation.
			const response = await dsl.stocks
				.decreaseStock(product.id, input as unknown as DecreaseStockDto)
				.expect(400)

			expect(response.body).toMatchObject({
				statusCode: 400,
				errors: expect.arrayContaining([
					expect.objectContaining({ path: [field] }),
				]),
			})

			const after = await prisma.stock.findUniqueOrThrow({
				where: { productId: product.id },
				include: { stockMovements: true },
			})

			expect(after).toEqual(before)
		},
	)

	it('404: should reject a request for a missing stock', async () => {
		const response = await dsl.stocks
			.decreaseStock(randomUUID(), { quantity: 10 })
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
		expect(await prisma.stock.count()).toBe(0)
		expect(await prisma.stockMovement.count()).toBe(0)
	})

	it('409: should reject insufficient stock without changing its balance or movements', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		await dsl.stocks.increaseStock(product.id, { quantity: 5 }).expect(204)

		const before = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})

		const response = await dsl.stocks
			.decreaseStock(product.id, { quantity: 6, reason: 'Damaged items' })
			.expect(409)

		expect(response.body).toMatchObject({
			statusCode: 409,
			message: 'Insufficient stock quantity!',
		})

		const after = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})

		expect(after).toEqual(before)
	})

	it('[CONCURRENCY] should prevent overselling under high contention', async () => {
		const initialQuantity = 12
		const concurrentRequests = 100

		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		await dsl.stocks
			.increaseStock(product.id, { quantity: initialQuantity })
			.expect(204)

		const responses = await Promise.all(
			Array.from({ length: concurrentRequests }, () => {
				return dsl.stocks.decreaseStock(product.id, { quantity: 10 })
			}),
		)

		const results = responses.reduce<Record<number, number>>(
			(acc, response) => {
				acc[response.status] = (acc[response.status] ?? 0) + 1

				return acc
			},
			{},
		)

		expect(results['204']).toBe(1)
		expect(results['409']).toBe(99)
	}, 60_000)
})
