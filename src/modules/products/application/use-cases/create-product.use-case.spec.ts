import { InMemoryProductsRepository } from '../../infrastructure/repositories/in-memory.products.repository.js'
import { CreateProductUseCase } from './create-product.use-case.js'
import { ProductAlreadyRegisteredError } from './errors/product-already-registered.error.js'

let productsRepository: InMemoryProductsRepository
let sut: CreateProductUseCase

describe('[USE CASE] Create product', () => {
	beforeEach(() => {
		productsRepository = new InMemoryProductsRepository()

		sut = new CreateProductUseCase(productsRepository)
	})

	it('should be able to create a product', async () => {
		const { product } = await sut.execute({
			name: 'Notebook ASUS Zenbook',
			sku: 'PRD-1234',
			price: 150_000,
			description:
				'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
		})

		expect(product.id).toBeTypeOf('string')
		expect(product.name).toBe('Notebook ASUS Zenbook')
		expect(product.description).toBe(
			'Notebook ASUS Zenbook S14, Intel Core Ultra 7, 16GB, 512G SSD',
		)
		expect(product.sku.toString()).toBe('PRD-1234')
		expect(product.price).toBe(150_000)
		expect(product.createdAt).toEqual(expect.any(Date))
		expect(product.updatedAt).toEqual(expect.any(Date))
	})

	it("should'n be able to create a product with a SKU already registered", async () => {
		await sut.execute({
			name: 'Notebook ASUS Zenbook',
			sku: 'PRD-1234',
			price: 150_000,
		})

		await expect(
			sut.execute({
				name: 'Notebook ASUS Zenbook',
				sku: 'PRD-1234',
				price: 150_000,
			}),
		).rejects.toThrow(ProductAlreadyRegisteredError)
	})
})
