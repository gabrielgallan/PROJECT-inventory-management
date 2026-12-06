import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[POST] /v1/products', () => {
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

	it('201: should create a product', async () => {
		const response = await dsl.products
			.createProduct({
				sku: 'prd-124',
				name: 'Notebook ASUS Vivobook',
				price: 150_000,
				description:
					'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
			})
			.expect(201)

		expect(response.body).toEqual({
			id: expect.any(String),
			sku: 'PRD-124',
			name: 'Notebook ASUS Vivobook',
			description:
				'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
			price: 150000,
			isActive: true,
			createdAt: expect.any(String),
			updatedAt: expect.any(String),
		})
	})

	it('409: should reject a duplicated SKU', async () => {
		await dsl.products
			.createProduct({
				sku: 'prd-124',
				name: 'Notebook ASUS Vivobook',
				price: 150_000,
				description:
					'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
			})
			.expect(201)

		await dsl.products
			.createProduct({
				sku: 'PRD-124',
				name: 'Another Notebook',
				price: 90_000,
			})
			.expect(409)
	})
})
