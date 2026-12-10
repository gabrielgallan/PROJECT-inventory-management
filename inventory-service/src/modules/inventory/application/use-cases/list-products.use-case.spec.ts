import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'
import { InMemoryProductsRepository } from '../../infrastructure/repositories/in-memory/in-memory.products.repository.js'
import { ListProductsUseCase } from './list-products.use-case.js'

describe('[USE CASE] List products', () => {
	let repository: InMemoryProductsRepository
	let sut: ListProductsUseCase

	beforeEach(async () => {
		repository = new InMemoryProductsRepository()
		sut = new ListProductsUseCase(repository)

		for (const [id, sku, name, description, isActive] of [
			['01', 'MON_01', 'Monitor LG', 'Full HD', false],
			['04', 'KEY-01', 'Keyboard', null, true],
			['03', 'MON-02', 'Monitor Dell', 'QHD', true],
			['02', 'MON_03', 'Monitor LG', 'Full HD', true],
		] as const) {
			await repository.create(
				ProductEntity.create(
					{
						sku: Sku.create(sku),
						price: 89900,
						name,
						description,
						isActive,
						createdAt: new Date(0),
					},
					id,
				),
			)
		}
	})

	it('should paginate only active products in stable order', async () => {
		const first = await sut.execute({ pagination: { page: 1, limit: 2 } })
		const second = await sut.execute({ pagination: { page: 2, limit: 2 } })
		const third = await sut.execute({ pagination: { page: 3, limit: 2 } })

		expect(first.products.map(({ id }) => id)).toEqual(['02', '03'])
		expect(second.products.map(({ id }) => id)).toEqual(['04'])
		expect(third.products).toEqual([])
	})

	it.each([
		[{ name: 'mOnItOr' }, ['02', '03']],
		[{ sku: 'mon_' }, ['02']],
		[{ description: 'full' }, ['02']],
		[{ name: 'monitor', sku: 'mon-', description: 'qhd' }, ['03']],
		[{ name: 'monitor', sku: 'mon-', description: 'full' }, []],
	] as const)(
		'should apply filters %j before pagination',
		async (filters, ids) => {
			const result = await sut.execute({
				pagination: { page: 1, limit: 2 },
				filters,
			})

			expect(result.products.map(({ id }) => id)).toEqual(ids)
		},
	)

	it.each([
		{ page: 0, limit: 2 },
		{ page: 1, limit: 1.5 },
	])('should reject invalid pagination %j', async (pagination) => {
		await expect(sut.execute({ pagination })).rejects.toThrow(RangeError)
	})
})
