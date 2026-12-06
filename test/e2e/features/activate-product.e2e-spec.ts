import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[PATCH] /v1/products/:productId/activate', () => {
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

	it('200: should activate an existing product', async () => {
		const product = await prisma.product.create({
			data: { sku: 'MON-24', name: 'Monitor', price: 89900, isActive: false },
		})

		const response = await dsl.products.activateProduct(product.id).expect(200)

		expect(response.body).toEqual({
			...product,
			isActive: true,
			createdAt: product.createdAt.toISOString(),
			updatedAt: expect.any(String),
		})

		const saved = await prisma.product.findUniqueOrThrow({
			where: { id: product.id },
		})
		expect(saved.isActive).toBe(true)
	})

	it('404: should reject a request for a missing product', async () => {
		const response = await dsl.products
			.activateProduct(randomUUID())
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
