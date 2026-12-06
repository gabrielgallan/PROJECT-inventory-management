import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../../../src/app.module.js'
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'
import { createDSL, type DSL } from '../dsl/dsl.factory.js'
import { databaseTestsHelper } from '../helpers/database.helper.js'

describe('[GET] /v1/products', () => {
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

	it('200: should filter and paginate active products', async () => {
		const monitor = { name: 'Monitor LG', description: 'Full HD', price: 89900 }

		await prisma.product.createMany({
			data: [
				{ ...monitor, sku: 'MON_03', isActive: true, createdAt: new Date(3) },
				{ ...monitor, sku: 'MON_02', isActive: true, createdAt: new Date(2) },
				{ ...monitor, sku: 'MON_01', isActive: false, createdAt: new Date(1) },
				{ ...monitor, sku: 'MON-04', isActive: true, createdAt: new Date(4) },
				{ ...monitor, sku: 'MON_05', name: 'TV LG', isActive: true },
				{ ...monitor, sku: 'MON_06', description: null, isActive: true },
			],
		})

		const filters = {
			name: 'monitor',
			sku: 'mon_',
			description: 'full hd',
			limit: 1,
		}
		const first = await dsl.products.listProducts(filters).expect(200)
		const second = await dsl.products
			.listProducts({ ...filters, page: 2 })
			.expect(200)
		const third = await dsl.products
			.listProducts({ ...filters, page: 3 })
			.expect(200)

		expect(first.body).toEqual({
			products: [
				expect.objectContaining({ ...monitor, sku: 'MON_02', isActive: true }),
			],
		})
		expect(second.body).toEqual({
			products: [
				expect.objectContaining({ ...monitor, sku: 'MON_03', isActive: true }),
			],
		})
		expect(third.body).toEqual({ products: [] })
	})
})
