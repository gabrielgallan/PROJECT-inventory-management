import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AppModule } from '../../src/app.module.js'
import { PrismaService } from '../../src/infrastructure/database/prisma/prisma.service.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[PATCH] /v1/products/:productId', () => {
	let app: INestApplication
	let prisma: PrismaService

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile()

		app = moduleRef.createNestApplication()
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

	it('should update and persist an existing product', async () => {
		const product = await prisma.product.create({
			data: {
				sku: 'PRD-124',
				name: 'Notebook ASUS Vivobook',
				description: 'Original description',
				price: 150_000,
				isActive: true,
			},
		})

		const changes = {
			name: 'Notebook ASUS Zenbook',
			description: null,
			price: 0,
		}

		const response = await request(app.getHttpServer())
			.patch(`/v1/products/${product.id}`)
			.send(changes)
			.expect(200)

		expect(response.body).toEqual({
			id: product.id,
			sku: product.sku,
			...changes,
			isActive: product.isActive,
			createdAt: product.createdAt.toISOString(),
			updatedAt: expect.any(String),
		})

		const savedProduct = await prisma.product.findUniqueOrThrow({
			where: { id: product.id },
		})

		expect(savedProduct).toMatchObject({ sku: product.sku, ...changes })
	})

	it('should return 404 when the product does not exist', async () => {
		const response = await request(app.getHttpServer())
			.patch(`/v1/products/${randomUUID()}`)
			.send({ name: 'Notebook ASUS Zenbook' })
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
