import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import type { CancelOrderDto } from '../../../src/modules/orders/presentation/dto/cancel-order.dto.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'
import { placeOrderWithProducts } from '../helpers/order.helper.js'

describe('[PATCH] /v1/orders/:orderId/cancel', () => {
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

	async function getStockState() {
		return prisma.stock.findMany({
			include: { stockMovements: { orderBy: { id: 'asc' } } },
			orderBy: { id: 'asc' },
		})
	}

	it('204: should cancel an order and restore all stock with cancellation movements', async () => {
		const order = await placeOrderWithProducts(dsl)
		const reason = 'Customer requested cancellation'

		const response = await dsl.orders
			.cancelOrder(order.id, { reason })
			.expect(204)

		expect(response.text).toBe('')
		const persisted = await prisma.order.findUniqueOrThrow({
			where: { id: order.id },
			include: { items: true },
		})
		expect(persisted).toMatchObject({
			status: 'CANCELED',
			total: order.total,
			canceledAt: expect.any(Date),
		})
		expect(persisted.updatedAt).toEqual(persisted.canceledAt)
		expect(persisted.items).toHaveLength(order.items.length)
		for (const item of order.items) {
			const stock = await prisma.stock.findUniqueOrThrow({
				where: { productId: item.productId },
				include: { stockMovements: true },
			})
			expect(stock.quantity).toBe(10)
			const cancellations = stock.stockMovements.filter(
				(movement) => movement.type === 'ORDER_CANCELED',
			)
			expect(cancellations).toHaveLength(1)
			expect(cancellations[0]).toMatchObject({
				stockId: stock.id,
				orderId: order.id,
				quantity: item.quantity,
				reason,
			})
		}
	})

	it('400: should reject an invalid order UUID', async () => {
		const response = await dsl.orders.cancelOrder('invalid-uuid').expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			message: 'Validation failed (uuid is expected)',
		})
		expect(await prisma.stockMovement.count()).toBe(0)
	})

	it('400: should reject an invalid cancellation reason without changing the order or stock', async () => {
		const order = await placeOrderWithProducts(dsl)
		const before = await getStockState()
		// Intentionally bypass the DTO type to exercise HTTP validation.
		const input = { reason: 123 } as unknown as CancelOrderDto

		const response = await dsl.orders.cancelOrder(order.id, input).expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			errors: expect.arrayContaining([
				expect.objectContaining({ path: ['reason'] }),
			]),
		})
		expect(await getStockState()).toEqual(before)
		expect(
			await prisma.order.findUniqueOrThrow({ where: { id: order.id } }),
		).toMatchObject({ status: 'CONFIRMED', canceledAt: null })
	})

	it('400: should roll back cancellation when a persisted item has an invalid quantity', async () => {
		const order = await placeOrderWithProducts(dsl)
		await prisma.orderItem.update({
			where: { id: order.items[1].id },
			data: { quantity: 0 },
		})
		const before = await getStockState()

		const response = await dsl.orders.cancelOrder(order.id).expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			message: 'Quantity input must be a positive integer!',
		})
		expect(await getStockState()).toEqual(before)
		expect(
			await prisma.order.findUniqueOrThrow({ where: { id: order.id } }),
		).toMatchObject({ status: 'CONFIRMED', canceledAt: null })
	})

	it('404: should reject a missing order', async () => {
		const response = await dsl.orders.cancelOrder(randomUUID()).expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
		expect(await prisma.order.count()).toBe(0)
		expect(await prisma.stockMovement.count()).toBe(0)
	})

	it('404: should roll back cancellation when an item has no stock record', async () => {
		const order = await placeOrderWithProducts(dsl)
		const productId = order.items[1].productId
		const stock = await prisma.stock.findUniqueOrThrow({ where: { productId } })
		await prisma.stockMovement.deleteMany({ where: { stockId: stock.id } })
		await prisma.stock.delete({ where: { id: stock.id } })
		const before = await getStockState()

		const response = await dsl.orders.cancelOrder(order.id).expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
		expect(await getStockState()).toEqual(before)
		expect(
			await prisma.order.findUniqueOrThrow({ where: { id: order.id } }),
		).toMatchObject({ status: 'CONFIRMED', canceledAt: null })
	})

	it('409: should reject an already canceled order without restoring stock again', async () => {
		const order = await placeOrderWithProducts(dsl)
		await dsl.orders.cancelOrder(order.id).expect(204)
		const stocksBefore = await getStockState()
		const orderBefore = await prisma.order.findUniqueOrThrow({
			where: { id: order.id },
		})

		const response = await dsl.orders.cancelOrder(order.id).expect(409)

		expect(response.body).toMatchObject({
			statusCode: 409,
			message: 'Order is already canceled!',
		})
		expect(await getStockState()).toEqual(stocksBefore)
		expect(
			await prisma.order.findUniqueOrThrow({ where: { id: order.id } }),
		).toEqual(orderBefore)
	})
})
