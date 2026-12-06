import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import type { ListStockMovementsDto } from '../../../src/modules/inventory/presentation/dto/list-stock-movements.dto.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[GET] /v1/stocks/:productId/movements', () => {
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

	async function seedMovements(stockId: string, count: number) {
		const movements = Array.from({ length: count }, (_, index) => ({
			id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
			stockId,
			orderId: null,
			type: index % 2 === 0 ? ('STOCK_IN' as const) : ('STOCK_OUT' as const),
			quantity: index + 1,
			reason: index % 2 === 0 ? 'Supplier delivery' : null,
			createdAt: new Date(Date.UTC(2026, 11, 1, 0, 0, Math.floor(index / 2))),
		}))

		// Reverse insertion and shared dates exercise ordering by createdAt and id.
		await prisma.stockMovement.createMany({ data: [...movements].reverse() })

		return movements.map((movement) => ({
			...movement,
			createdAt: movement.createdAt.toISOString(),
		}))
	}

	it('200: should list only the product movements in order and paginate them', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
		})
		const movements = await seedMovements(stock.id, 3)

		const { body: otherProduct } = await dsl.products
			.createProduct({ name: 'Keyboard', price: 10000, sku: 'KEY-1234' })
			.expect(201)

		await dsl.stocks.increaseStock(otherProduct.id, { quantity: 5 }).expect(204)

		const first = await dsl.stocks
			.listStockMovements(product.id, { page: 1, limit: 2 })
			.expect(200)
		const second = await dsl.stocks
			.listStockMovements(product.id, { page: 2, limit: 2 })
			.expect(200)
		const third = await dsl.stocks
			.listStockMovements(product.id, { page: 3, limit: 2 })
			.expect(200)

		expect(first.body).toEqual(movements.slice(0, 2))
		expect(second.body).toEqual(movements.slice(2))
		expect(third.body).toEqual([])
	})

	it('200: should default to the first page with twenty movements', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
		})
		const movements = await seedMovements(stock.id, 21)

		const first = await dsl.stocks.listStockMovements(product.id).expect(200)
		const second = await dsl.stocks
			.listStockMovements(product.id, { page: 2 })
			.expect(200)

		expect(first.body).toEqual(movements.slice(0, 20))
		expect(second.body).toEqual(movements.slice(20))
	})

	it('200: should return an empty list for a stock without movements', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		const response = await dsl.stocks.listStockMovements(product.id).expect(200)

		expect(response.body).toEqual([])
	})

	it('400: should reject an invalid product UUID', async () => {
		const response = await dsl.stocks
			.listStockMovements('invalid-uuid')
			.expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			message: 'Validation failed (uuid is expected)',
		})
	})

	it.each([
		{ scenario: 'page below one', query: { page: 0 }, field: 'page' },
		{ scenario: 'fractional page', query: { page: 1.5 }, field: 'page' },
		{ scenario: 'non-numeric page', query: { page: 'invalid' }, field: 'page' },
		{ scenario: 'limit below one', query: { limit: 0 }, field: 'limit' },
		{
			scenario: 'limit above one hundred',
			query: { limit: 101 },
			field: 'limit',
		},
		{ scenario: 'fractional limit', query: { limit: 1.5 }, field: 'limit' },
		{
			scenario: 'non-numeric limit',
			query: { limit: 'invalid' },
			field: 'limit',
		},
	])('400: should reject $scenario', async ({ query, field }) => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		// Intentionally bypass the DTO type to exercise HTTP validation.
		const response = await dsl.stocks
			.listStockMovements(
				product.id,
				query as unknown as Partial<ListStockMovementsDto>,
			)
			.expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: [field] }),
			]),
		})
	})

	it('404: should reject a request for a missing stock', async () => {
		const response = await dsl.stocks
			.listStockMovements(randomUUID())
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
