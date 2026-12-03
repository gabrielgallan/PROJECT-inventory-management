import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../infrastructure/database/database.module.js'
import { StockRepository } from './domain/repositories/stock.repository.js'
import { PrismaStockRepository } from './infrastructure/repositories/prisma/prisma.stock.repository.js'

@Module({
	imports: [DatabaseModule],
	controllers: [],
	providers: [
		{
			provide: StockRepository,
			useClass: PrismaStockRepository,
		},
	],
	exports: [StockRepository],
})
export class InventoryModule {}
