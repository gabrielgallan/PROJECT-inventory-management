import { CreateProductDto } from '../../../src/modules/inventory/presentation/dto/create-product.dto.js'
import { ListProductsDto } from '../../../src/modules/inventory/presentation/dto/list-products.dto.js'
import { UpdateProductDto } from '../../../src/modules/inventory/presentation/dto/update-product.dto.js'
import { AbstractDSL } from './abstract.dsl.js'

export class ProductsDSL extends AbstractDSL {
	createProduct(createProductDto: CreateProductDto) {
		return this.req()
			.post('/v1/products')
			.set(this.headers)
			.send(createProductDto)
	}

	getProduct(productId: string) {
		return this.req().get(`/v1/products/${productId}`).set(this.headers)
	}

	listProducts(query: Partial<ListProductsDto> = {}) {
		return this.req().get('/v1/products').set(this.headers).query(query)
	}

	updateProduct(productId: string, changes: UpdateProductDto) {
		return this.req()
			.patch(`/v1/products/${productId}`)
			.set(this.headers)
			.send(changes)
	}

	activateProduct(productId: string) {
		return this.req()
			.patch(`/v1/products/${productId}/activate`)
			.set(this.headers)
	}

	deactivateProduct(productId: string) {
		return this.req()
			.patch(`/v1/products/${productId}/deactivate`)
			.set(this.headers)
	}
}
