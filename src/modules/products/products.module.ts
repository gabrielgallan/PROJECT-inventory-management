import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../infrastructure/database/database.module.js'
import { ProductsService } from './application/services/products.service.js'
import { CreateProductUseCase } from './application/use-cases/create-product.use-case.js'
import { UpdateProductUseCase } from './application/use-cases/update-product.use-case.js'
import { ProductsRepository } from './domain/repositories/product.repository.js'
import { PrismaProductsRepository } from './infrastructure/repositories/prisma.products.repository.js'
import { ProductsController } from './presentation/products.controller.js'

@Module({
	imports: [DatabaseModule],
	controllers: [ProductsController],
	providers: [
		{
			provide: ProductsRepository,
			useClass: PrismaProductsRepository,
		},

		ProductsService,
		CreateProductUseCase,
		UpdateProductUseCase,
	],
	exports: [ProductsRepository, ProductsService],
})
export class ProductsModule {}
