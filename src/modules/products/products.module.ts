import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../infrastructure/database/database.module.js'
import { InventoryModule } from '../inventory/inventory.module.js'
import { ProductsService } from './application/services/products.service.js'
import { ActivateProductUseCase } from './application/use-cases/activate-product.use-case.js'
import { CreateProductUseCase } from './application/use-cases/create-product.use-case.js'
import { DeactivateProductUseCase } from './application/use-cases/deactivate-product.use-case.js'
import { GetProductUseCase } from './application/use-cases/get-product.use-case.js'
import { ListProductsUseCase } from './application/use-cases/list-products.use-case.js'
import { UpdateProductUseCase } from './application/use-cases/update-product.use-case.js'
import { ProductsRepository } from './domain/repositories/product.repository.js'
import { PrismaProductsRepository } from './infrastructure/repositories/prisma.products.repository.js'
import { ProductsController } from './presentation/products.controller.js'

@Module({
	imports: [DatabaseModule, InventoryModule],
	controllers: [ProductsController],
	providers: [
		{
			provide: ProductsRepository,
			useClass: PrismaProductsRepository,
		},
		ProductsService,
		CreateProductUseCase,
		GetProductUseCase,
		DeactivateProductUseCase,
		ActivateProductUseCase,
		ListProductsUseCase,
		UpdateProductUseCase,
	],
	exports: [ProductsRepository, ProductsService],
})
export class ProductsModule {}
