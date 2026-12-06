import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import type { IncreaseStockDto } from '../../../src/modules/inventory/presentation/dto/increase-stock.dto.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[POST] /v1/stocks/:productId/increase', () => {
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

	it('204: should increase a product stock and persist its movement', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		const response = await dsl.stocks
			.increaseStock(product.id, {
				quantity: 10,
				reason: 'Package has arrived',
			})
			.expect(204)

		expect(response.text).toBe('')

		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
			include: { stockMovements: true },
		})

		expect(stock.quantity).toBe(10)
		expect(stock.stockMovements).toHaveLength(1)
		expect(stock.stockMovements).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					stockId: stock.id,
					type: 'STOCK_IN',
					quantity: 10,
					reason: 'Package has arrived',
					orderId: null,
				}),
			]),
		)
	})

	it('400: should reject an invalid product UUID', async () => {
		const response = await dsl.stocks
			.increaseStock('invalid-uuid', { quantity: 10 })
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
				.increaseStock(product.id, input as unknown as IncreaseStockDto)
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
			.increaseStock(randomUUID(), { quantity: 10 })
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
		expect(await prisma.stock.count()).toBe(0)
		expect(await prisma.stockMovement.count()).toBe(0)
	})
})
