import type { OrderDto } from '../../../src/modules/orders/presentation/dto/order.dto.js'
import type { ProductDto } from '../../../src/modules/products/presentation/dto/product.dto.js'
import type { DSL } from '../dsl/dsl.factory.js'

export async function placeOrderWithProducts(dsl: DSL): Promise<OrderDto> {
	const products: ProductDto[] = []
	for (const input of [
		{ name: 'Notebook ASUS', sku: 'NOTE-001', price: 150_000 },
		{ name: 'Monitor LG', sku: 'MON-001', price: 89_900 },
	]) {
		const { body: product } = await dsl.products
			.createProduct(input)
			.expect(201)
		await dsl.stocks.increaseStock(product.id, { quantity: 10 }).expect(204)
		products.push(product)
	}

	const { body: order } = await dsl.orders
		.placeOrder({
			items: [
				{ productId: products[0].id, quantity: 2 },
				{ productId: products[1].id, quantity: 3 },
			],
		})
		.expect(201)

	return order
}
