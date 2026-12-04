import { INestApplication } from '@nestjs/common'
import { ProductsDSL } from './product.dsl.js'
import { StocksDSL } from './stock.dsl.js'

export function createDSL(app: INestApplication) {
	return {
		products: new ProductsDSL(app),
		stocks: new StocksDSL(app),
		app,
	}
}

export type DSL = ReturnType<typeof createDSL>
