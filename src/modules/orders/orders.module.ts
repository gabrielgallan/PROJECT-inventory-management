import { Module } from '@nestjs/common'
import { CacheModule } from '../../infrastructure/cache/cache.module.js'
import { DatabaseModule } from '../../infrastructure/database/database.module.js'
import { InventoryModule } from '../inventory/inventory.module.js'
import { ProductsModule } from '../products/products.module.js'
import { CancelOrderUseCase } from './application/use-cases/cancel-order.use-case.js'
import { GetOrderUseCase } from './application/use-cases/get-order.use-case.js'
import { ListOrdersUseCase } from './application/use-cases/list-orders.use-case.js'
import { PlaceOrderUseCase } from './application/use-cases/place-order.use-case.js'
import { OrdersRepository } from './domain/repositories/orders.repository.js'
import { PrismaOrdersRepository } from './infrastructure/repositories/prisma.orders.repository.js'
import { OrdersController } from './presentation/orders.controller.js'

@Module({
	imports: [CacheModule, DatabaseModule, InventoryModule, ProductsModule],
	controllers: [OrdersController],
	providers: [
		{
			provide: OrdersRepository,
			useClass: PrismaOrdersRepository,
		},
		PlaceOrderUseCase,
		CancelOrderUseCase,
		GetOrderUseCase,
		ListOrdersUseCase,
	],
	exports: [OrdersRepository],
})
export class OrdersModule {}
