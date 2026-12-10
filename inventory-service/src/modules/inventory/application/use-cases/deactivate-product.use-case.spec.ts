import { vi } from 'vitest'
import { ResourceNotFoundError } from '../../../../common/core/errors/resource-not-found.error.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'
import { InMemoryProductsRepository } from '../../infrastructure/repositories/in-memory/in-memory.products.repository.js'
import { DeactivateProductUseCase } from './deactivate-product.use-case.js'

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

describe('[USE CASE] Deactivate product', () => {
	it('should change and save the product state', async () => {
		const product = await createProduct(true)
		const previousUpdatedAt = product.updatedAt
		const save = vi.spyOn(repository, 'save')
		const sut = new DeactivateProductUseCase(repository)

		const result = await sut.execute({ productId: product.id })

		expect(result.product.isActive).toBe(false)
		expect(result.product.updatedAt.getTime()).toBeGreaterThan(
			previousUpdatedAt.getTime(),
		)
		expect(save).toHaveBeenCalledExactlyOnceWith(result.product)
		expect(await repository.findOneById(product.id)).toMatchObject({
			isActive: false,
		})
	})

	it('should return the product without saving when already in the requested state', async () => {
		const product = await createProduct(false)
		const previousUpdatedAt = product.updatedAt
		const save = vi.spyOn(repository, 'save')
		const sut = new DeactivateProductUseCase(repository)

		const result = await sut.execute({ productId: product.id })

		expect(result.product).toBe(product)
		expect(result.product.updatedAt).toEqual(previousUpdatedAt)
		expect(save).not.toHaveBeenCalled()
	})

	it('should reject a missing product', async () => {
		const sut = new DeactivateProductUseCase(repository)

		await expect(sut.execute({ productId: 'missing' })).rejects.toThrow(
			ResourceNotFoundError,
		)
	})
})
