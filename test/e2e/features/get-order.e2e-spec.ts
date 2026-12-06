import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'
import { placeOrderWithProducts } from '../helpers/order.helper.js'

describe('[GET] /v1/orders/:orderId', () => {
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

	it('200: should retrieve an order with its items before and after cancellation', async () => {
		const order = await placeOrderWithProducts(dsl)

		const confirmed = await dsl.orders.getOrder(order.id).expect(200)

		expect(confirmed.body).toEqual({
			...order,
			items: expect.arrayContaining(order.items),
		})
		expect(confirmed.body.items).toHaveLength(2)

		await dsl.orders.cancelOrder(order.id).expect(204)
		const canceled = await dsl.orders.getOrder(order.id).expect(200)
		const persisted = await prisma.order.findUniqueOrThrow({
			where: { id: order.id },
		})

		expect(canceled.body).toEqual({
			...order,
			status: 'CANCELED',
			items: expect.arrayContaining(order.items),
			updatedAt: persisted.updatedAt.toISOString(),
			canceledAt: persisted.canceledAt?.toISOString(),
		})
		expect(canceled.body.items).toHaveLength(2)
	})

	it('400: should reject an invalid order UUID', async () => {
		const response = await dsl.orders.getOrder('invalid-uuid').expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			message: 'Validation failed (uuid is expected)',
		})
	})

	it('404: should reject a missing order', async () => {
		const response = await dsl.orders.getOrder(randomUUID()).expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
