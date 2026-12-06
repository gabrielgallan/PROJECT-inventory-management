import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[PATCH] /v1/products/:productId', () => {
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

	it('200: should update and persist an existing product', async () => {
		const { body: product } = await dsl.products
			.createProduct({
				sku: 'PRD-124',
				name: 'Notebook ASUS Vivobook',
				description: 'Original description',
				price: 150_000,
			})
			.expect(201)

		const changes = {
			name: 'Notebook ASUS Zenbook',
			description: null,
			price: 0,
		}

		const response = await dsl.products
			.updateProduct(product.id, changes)
			.expect(200)

		expect(response.body).toEqual({
			id: product.id,
			sku: product.sku,
			...changes,
			isActive: product.isActive,
			createdAt: product.createdAt,
			updatedAt: expect.any(String),
		})

		const savedProduct = await prisma.product.findUniqueOrThrow({
			where: { id: product.id },
		})

		expect(savedProduct).toMatchObject({ sku: product.sku, ...changes })
	})

	it('404: should reject a request for a missing product', async () => {
		const response = await dsl.products
			.updateProduct(randomUUID(), { name: 'Notebook ASUS Zenbook' })
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
