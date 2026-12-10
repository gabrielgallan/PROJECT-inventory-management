import { vi } from 'vitest'
import { ResourceNotFoundError } from '../../../../common/core/errors/resource-not-found.error.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'
import { InMemoryProductsRepository } from '../../infrastructure/repositories/in-memory/in-memory.products.repository.js'
import { GetProductUseCase } from './get-product.use-case.js'

let repository: InMemoryProductsRepository

beforeEach(() => {
	repository = new InMemoryProductsRepository()
})

async function createProduct(isActive: boolean) {
	return repository.create(
		ProductEntity.create({
			name: 'Notebook ASUS Zenbook',
			sku: Sku.create('PRD-1234'),
			price: 150_000,
			isActive,
			updatedAt: new Date('2025-01-01T00:00:00Z'),
		}),
	)
}

describe('[USE CASE] Get product', () => {
	it.each([true, false])(
		'should return a product with isActive=%s',
		async (isActive) => {
			const product = await createProduct(isActive)
			const save = vi.spyOn(repository, 'save')
			const sut = new GetProductUseCase(repository)

			const result = await sut.execute({ productId: product.id })

			expect(result.product).toBe(product)
			expect(result.product.isActive).toBe(isActive)
			expect(save).not.toHaveBeenCalled()
		},
	)

	it('should reject a missing product', async () => {
		const sut = new GetProductUseCase(repository)

		await expect(sut.execute({ productId: 'missing' })).rejects.toThrow(
			ResourceNotFoundError,
		)
	})
})
