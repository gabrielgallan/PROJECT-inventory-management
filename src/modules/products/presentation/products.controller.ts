import {
	Body,
	ConflictException,
	Controller,
	Get,
	HttpCode,
	NotFoundException,
	Param,
	Patch,
	Post,
	Query,
} from '@nestjs/common'
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { ActivateProductUseCase } from '../application/use-cases/activate-product.use-case.js'
import { CreateProductUseCase } from '../application/use-cases/create-product.use-case.js'
import { DeactivateProductUseCase } from '../application/use-cases/deactivate-product.use-case.js'
import { ProductAlreadyRegisteredError } from '../application/use-cases/errors/product-already-registered.error.js'
import { ResourceNotFoundError } from '../application/use-cases/errors/resource-not-found.error.js'
import { GetProductUseCase } from '../application/use-cases/get-product.use-case.js'
import { ListProductsUseCase } from '../application/use-cases/list-products.use-case.js'
import { UpdateProductUseCase } from '../application/use-cases/update-product.use-case.js'
import { ActivateProductDto } from './dto/activate-product.dto.js'
import { CreateProductDto } from './dto/create-product.dto.js'
import { DeactivateProductDto } from './dto/deactivate-product.dto.js'
import { GetProductDto } from './dto/get-product.dto.js'
import {
	ListProductsDto,
	ListProductsResponseDto,
} from './dto/list-products.dto.js'
import { ProductDto } from './dto/product.dto.js'
import { UpdateProductDto } from './dto/update-product.dto.js'
import { ProductsPresenter } from './products.presenter.js'

@ApiTags('Products')
@Controller('v1/products')
export class ProductsController {
	constructor(
		private createProductUseCase: CreateProductUseCase,
		private activateProductUseCase: ActivateProductUseCase,
		private deactivateProductUseCase: DeactivateProductUseCase,
		private getProductUseCase: GetProductUseCase,
		private listProductsUseCase: ListProductsUseCase,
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

	@Patch(':productId/activate')
	@HttpCode(200)
	@ApiOkResponse({ type: ProductDto })
	@ApiNotFoundResponse()
	async activateProduct(
		@Param() params: ActivateProductDto,
	): Promise<ProductDto> {
		try {
			const { product } = await this.activateProductUseCase.execute(params)

			return ProductsPresenter.toHTTP(product)
		} catch (error: unknown) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}

	@Patch(':productId/deactivate')
	@HttpCode(200)
	@ApiOkResponse({ type: ProductDto })
	@ApiNotFoundResponse()
	async deactivateProduct(
		@Param() params: DeactivateProductDto,
	): Promise<ProductDto> {
		try {
			const { product } = await this.deactivateProductUseCase.execute(params)

			return ProductsPresenter.toHTTP(product)
		} catch (error: unknown) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}

	@Get(':productId')
	@HttpCode(200)
	@ApiOkResponse({ type: ProductDto })
	@ApiNotFoundResponse()
	async getProduct(@Param() params: GetProductDto): Promise<ProductDto> {
		try {
			const { product } = await this.getProductUseCase.execute(params)

			return ProductsPresenter.toHTTP(product)
		} catch (error: unknown) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}

	@Get()
	@HttpCode(200)
	@ApiOkResponse({ type: ListProductsResponseDto })
	async listProducts(
		@Query() query: ListProductsDto,
	): Promise<ListProductsResponseDto> {
		const { page, limit, ...filters } = query
		const { products } = await this.listProductsUseCase.execute({
			pagination: { page, limit },
			filters,
		})

		return { products: products.map(ProductsPresenter.toHTTP) }
	}
}
