import { randomUUID } from 'node:crypto'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AppModule } from '../../src/app.module.js'
import { PrismaService } from '../../src/infrastructure/database/prisma/prisma.service.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[PATCH] /v1/products/:productId/deactivate', () => {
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

	it('should deactivate an existing product', async () => {
		const product = await prisma.product.create({
			data: { sku: 'MON-24', name: 'Monitor', price: 89900, isActive: true },
		})

		const response = await request(app.getHttpServer())
			.patch(`/v1/products/${product.id}/deactivate`)
			.expect(200)

		expect(response.body).toEqual({
			...product,
			isActive: false,
			createdAt: product.createdAt.toISOString(),
			updatedAt: expect.any(String),
		})

		const saved = await prisma.product.findUniqueOrThrow({
			where: { id: product.id },
		})
		expect(saved.isActive).toBe(false)
	})

	it('should return 404 when the product does not exist', async () => {
		const response = await request(app.getHttpServer())
			.patch(`/v1/products/${randomUUID()}/deactivate`)
			.expect(404)

		expect(response.body).toMatchObject({
			statusCode: 404,
			message: 'Resource not found!',
		})
	})
})
