import {
	Body,
	ConflictException,
	Controller,
	HttpCode,
	NotFoundException,
	Param,
	Patch,
	Post,
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { CreateProductUseCase } from '../application/use-cases/create-product.use-case.js'
import { ProductAlreadyRegisteredError } from '../application/use-cases/errors/product-already-registered.error.js'
import { ResourceNotFoundError } from '../application/use-cases/errors/resource-not-found.error.js'
import { UpdateProductUseCase } from '../application/use-cases/update-product.use-case.js'
import { CreateProductDto } from './dto/create-product.dto.js'
import { ProductDto } from './dto/product.dto.js'
import { UpdateProductDto } from './dto/update-product.dto.js'
import { ProductsPresenter } from './products.presenter.js'

@ApiTags('Products')
@Controller('v1/products')
export class ProductsController {
	constructor(
		private createProductUseCase: CreateProductUseCase,
		private updateProductUseCase: UpdateProductUseCase,
	) {}

	@Post()
	@HttpCode(201)
	async create(
		@Body() createProductDto: CreateProductDto,
	): Promise<ProductDto> {
		try {
			const { product } =
				await this.createProductUseCase.execute(createProductDto)

			return ProductsPresenter.toHTTP(product)
		} catch (error: unknown) {
			if (error instanceof ProductAlreadyRegisteredError) {
				throw new ConflictException(error.message)
			}

			throw error
		}
	}

	@Patch(':productId')
	@HttpCode(200)
	async update(
		@Param('productId') productId: string,
		@Body() updateProductDto: UpdateProductDto,
	): Promise<ProductDto> {
		try {
			const { product } = await this.updateProductUseCase.execute({
				...updateProductDto,
				productId,
			})

			return ProductsPresenter.toHTTP(product)
		} catch (error: unknown) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}
}
