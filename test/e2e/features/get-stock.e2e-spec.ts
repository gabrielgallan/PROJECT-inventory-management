import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[GET] /v1/stocks/:productId', () => {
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

	it('200: should return the initial stock of a product', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		const response = await dsl.stocks.getStock(product.id).expect(200)
		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
		})

		expect(response.body).toEqual({
			id: stock.id,
			productId: product.id,
			quantity: 0,
			createdAt: stock.createdAt.toISOString(),
			updatedAt: stock.updatedAt.toISOString(),
		})
	})

	it('200: should return the current stock after movements', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				name: 'Monitor LG',
				description: 'Full HD',
				price: 89900,
				sku: 'PRD-9876',
			})
			.expect(201)

		await dsl.stocks.increaseStock(product.id, { quantity: 10 }).expect(204)
		await dsl.stocks.decreaseStock(product.id, { quantity: 3 }).expect(204)

		const response = await dsl.stocks.getStock(product.id).expect(200)
		const stock = await prisma.stock.findUniqueOrThrow({
			where: { productId: product.id },
		})

		expect(response.body).toEqual({
			id: stock.id,
			productId: product.id,
			quantity: 7,
			createdAt: stock.createdAt.toISOString(),
			updatedAt: stock.updatedAt.toISOString(),
		})
	})

	it('400: should reject an invalid product UUID', async () => {
		const response = await dsl.stocks.getStock('invalid-uuid').expect(400)

		expect(response.body).toMatchObject({
			statusCode: 400,
			message: 'Validation failed (uuid is expected)',
		})
	})

	it('404: should reject a request for a missing stock', async () => {
		const response = await dsl.stocks.getStock(randomUUID()).expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
