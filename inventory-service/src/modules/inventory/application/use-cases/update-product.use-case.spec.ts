import { ResourceNotFoundError } from '../../../../common/core/errors/resource-not-found.error.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { Sku } from '../../domain/entities/sku.vo.js'
import { InMemoryProductsRepository } from '../../infrastructure/repositories/in-memory/in-memory.products.repository.js'
import { UpdateProductUseCase } from './update-product.use-case.js'

let productsRepository: InMemoryProductsRepository
let sut: UpdateProductUseCase

describe('[USE CASE] Update product', () => {
	beforeEach(() => {
		productsRepository = new InMemoryProductsRepository()

		sut = new UpdateProductUseCase(productsRepository)
	})

	it('should be able to update a product', async () => {
		await productsRepository.create(
			ProductEntity.create(
				{
					name: 'Notebook ASUS Zenbook',
					sku: Sku.create('PRD-1234'),
					price: 150_000,
					description:
						'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
				},
				'prod-1',
			),
		)

		await sut.execute({
			productId: 'prod-1',
			name: 'Notebook ASUS Vivobook',
			description:
				'Notebook ASUS Vivobook 15 AMD Ryzen7 5825U, 16GB, 512GB SSD',
			price: 75_000,
		})

		expect(productsRepository.items[0].id).toBe('prod-1')
		expect(productsRepository.items[0].name).toBe('Notebook ASUS Vivobook')
		expect(productsRepository.items[0].description).toBe(
			'Notebook ASUS Vivobook 15 AMD Ryzen7 5825U, 16GB, 512GB SSD',
		)
		expect(productsRepository.items[0].sku.toString()).toBe('PRD-1234')
		expect(productsRepository.items[0].price).toBe(75_000)
	})

	it('should accept zero price and clear the description while preserving omitted fields', async () => {
		const product = ProductEntity.create({
			name: 'Notebook ASUS Zenbook',
			sku: Sku.create('PRD-1234'),
			price: 150_000,
			description: 'Original description',
		})
		await productsRepository.create(product)

		await sut.execute({
			productId: product.id,
			price: 0,
			description: null,
		})

		expect(productsRepository.items[0].price).toBe(0)
		expect(productsRepository.items[0].description).toBeNull()
		expect(productsRepository.items[0].name).toBe('Notebook ASUS Zenbook')
		expect(productsRepository.items[0].sku.toString()).toBe('PRD-1234')
	})

	it("should'n be able to update a product doesn't exists", async () => {
		await expect(
			sut.execute({
				productId: 'non-existing-prod',
				name: 'Notebook ASUS Vivobook',
			}),
		).rejects.toThrow(ResourceNotFoundError)
	})
})
