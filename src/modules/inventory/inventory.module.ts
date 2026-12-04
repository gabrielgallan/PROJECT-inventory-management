import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../infrastructure/database/database.module.js'
import { StockService } from './application/services/stock.service.js'
import { DecreaseStockUseCase } from './application/use-cases/decrease-stock.use-case.js'
import { GetStockUseCase } from './application/use-cases/get-stock.use-case.js'
import { IncreaseStockUseCase } from './application/use-cases/increase-stock.use-case.js'
import { ListStockMovementsUseCase } from './application/use-cases/list-stock-movements.use-case.js'
import { StockRepository } from './domain/repositories/stock.repository.js'
import { StockMovementRepository } from './domain/repositories/stock-movement.repository.js'
import { PrismaStockRepository } from './infrastructure/repositories/prisma/prisma.stock.repository.js'
import { PrismaStockMovementRepository } from './infrastructure/repositories/prisma/prisma.stock-movement.repository.js'
import { StockController } from './presentation/stock.controller.js'

@Module({
	imports: [DatabaseModule],
	controllers: [StockController],
	providers: [
		{
			provide: StockRepository,
			useClass: PrismaStockRepository,
		},
		{
			provide: StockMovementRepository,
			useClass: PrismaStockMovementRepository,
		},
		StockService,
		IncreaseStockUseCase,
		DecreaseStockUseCase,
		GetStockUseCase,
		ListStockMovementsUseCase,
	],
	exports: [StockService, StockRepository, StockMovementRepository],
})
export class InventoryModule {}
