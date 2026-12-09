import { INestApplication } from '@nestjs/common'
import { OrdersDSL } from './order.dsl.js'
import { ProductsDSL } from './product.dsl.js'
import { StocksDSL } from './stock.dsl.js'

export function createDSL(app: INestApplication) {
	return {
		products: new ProductsDSL(app),
		stocks: new StocksDSL(app),
		orders: new OrdersDSL(app),
		app,
	}
}

export type DSL = ReturnType<typeof createDSL>
