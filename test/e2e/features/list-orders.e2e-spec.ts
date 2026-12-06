import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[GET] /v1/orders', () => {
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

	it('200: should list confirmed and canceled orders with their items and stable pagination', async () => {
		const empty = await dsl.orders.listOrders().expect(200)
		expect(empty.body).toEqual({ orders: [] })

		const productId = randomUUID()
		const ids = [randomUUID(), randomUUID(), randomUUID()].sort()
		for (const [index, id] of [...ids].reverse().entries()) {
			await prisma.order.create({
				data: {
					id,
					idempotencyKey: randomUUID(),
					status: index === 0 ? 'CANCELED' : 'CONFIRMED',
					total: 2_000,
					createdAt: new Date('2026-01-01'),
					canceledAt: index === 0 ? new Date('2026-01-02') : null,
					items: { create: [{ productId, quantity: 2, unitPrice: 1_000 }] },
				},
			})
		}

		const defaults = await dsl.orders.listOrders().expect(200)
		const first = await dsl.orders.listOrders({ page: 1, limit: 2 }).expect(200)
		const second = await dsl.orders
			.listOrders({ page: 2, limit: 2 })
			.expect(200)
		const third = await dsl.orders.listOrders({ page: 3, limit: 2 }).expect(200)

		expect(
			defaults.body.orders.map((order: { id: string }) => order.id),
		).toEqual(ids)
		expect(first.body.orders.map((order: { id: string }) => order.id)).toEqual(
			ids.slice(0, 2),
		)
		expect(second.body.orders.map((order: { id: string }) => order.id)).toEqual(
			ids.slice(2),
		)
		expect(third.body).toEqual({ orders: [] })
		expect(second.body.orders[0].status).toBe('CANCELED')
		for (const order of defaults.body.orders) {
			expect(order).toMatchObject({
				total: 2_000,
				createdAt: '2026-01-01T00:00:00.000Z',
				updatedAt: expect.any(String),
			})
			expect(order.items).toEqual([
				{ id: expect.any(String), productId, quantity: 2, unitPrice: 1_000 },
			])
		}
	})

	it('400: should reject an invalid page', async () => {
		const response = await dsl.orders.listOrders({ page: 0 }).expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: ['page'] }),
			]),
		})
	})

	it('400: should reject an invalid limit', async () => {
		const response = await dsl.orders.listOrders({ limit: 101 }).expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: ['limit'] }),
			]),
		})
	})
})
