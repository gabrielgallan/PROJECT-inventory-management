import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_PIPE } from '@nestjs/core'
import { ZodValidationPipe } from 'nestjs-zod'
import { RetryModule } from './common/retry/retry.module.js'
import { envSchema } from './infrastructure/env/env.js'
import { EnvModule } from './infrastructure/env/env.module.js'
import { InventoryModule } from './modules/inventory/inventory.module.js'
import { OrdersModule } from './modules/orders/orders.module.js'
import { ProductsModule } from './modules/products/products.module.js'

@Module({
	imports: [
		EnvModule,
		ConfigModule.forRoot({
			isGlobal: true,
			validate: (env) => envSchema.parse(env),
		}),
		ProductsModule,
		OrdersModule,
		InventoryModule,
		RetryModule,
	],
	providers: [
		{
			provide: APP_PIPE,
			useClass: ZodValidationPipe,
		},
	],
})
export class AppModule {}
