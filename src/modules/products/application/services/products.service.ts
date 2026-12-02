import { Inject, Injectable } from '@nestjs/common'
import {
	type IProductsRepository,
	ProductsRepository,
} from '../../domain/repositories/product.repository.js'

@Injectable()
export class ProductsService {
	constructor(
		@Inject(ProductsRepository)
		private productsRepository: IProductsRepository,
	) {}

	async findById(id: string) {
		return this.productsRepository.findOneById(id)
	}
}
