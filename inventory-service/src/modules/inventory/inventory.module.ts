import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../infrastructure/database/database.module.js'
import { ProductsService } from './application/services/products.service.js'
import { StockService } from './application/services/stock.service.js'
import { ActivateProductUseCase } from './application/use-cases/activate-product.use-case.js'
import { CreateProductUseCase } from './application/use-cases/create-product.use-case.js'
import { DeactivateProductUseCase } from './application/use-cases/deactivate-product.use-case.js'
import { DecreaseStockUseCase } from './application/use-cases/decrease-stock.use-case.js'
import { GetProductUseCase } from './application/use-cases/get-product.use-case.js'
import { GetStockUseCase } from './application/use-cases/get-stock.use-case.js'
import { IncreaseStockUseCase } from './application/use-cases/increase-stock.use-case.js'
import { ListProductsUseCase } from './application/use-cases/list-products.use-case.js'
import { ListStockMovementsUseCase } from './application/use-cases/list-stock-movements.use-case.js'
import { UpdateProductUseCase } from './application/use-cases/update-product.use-case.js'
import { ProductsRepository } from './domain/repositories/product.repository.js'
import { StockRepository } from './domain/repositories/stock.repository.js'
import { StockMovementRepository } from './domain/repositories/stock-movement.repository.js'
import { PrismaProductsRepository } from './infrastructure/repositories/prisma/prisma.products.repository.js'
import { PrismaStockRepository } from './infrastructure/repositories/prisma/prisma.stock.repository.js'
import { PrismaStockMovementRepository } from './infrastructure/repositories/prisma/prisma.stock-movement.repository.js'
import { ProductsController } from './presentation/products.controller.js'
import { StockController } from './presentation/stock.controller.js'

@Module({
	imports: [DatabaseModule],
	controllers: [StockController, ProductsController],
	providers: [
		{
			provide: StockRepository,
			useClass: PrismaStockRepository,
		},
		{
			provide: StockMovementRepository,
			useClass: PrismaStockMovementRepository,
		},
		{
			provide: ProductsRepository,
			useClass: PrismaProductsRepository,
		},
		StockService,
		IncreaseStockUseCase,
		DecreaseStockUseCase,
		GetStockUseCase,
		ListStockMovementsUseCase,
		ProductsService,
		CreateProductUseCase,
		GetProductUseCase,
		DeactivateProductUseCase,
		ActivateProductUseCase,
		ListProductsUseCase,
		UpdateProductUseCase,
	],
	exports: [
		StockService,
		StockRepository,
		StockMovementRepository,
		ProductsRepository,
		ProductsService,
	],
})
export class InventoryModule {}
