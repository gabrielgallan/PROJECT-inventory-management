import { INestApplication } from '@nestjs/common'
import { ProductsDSL } from './product.dsl.js'

export function createDSL(app: INestApplication) {
	return {
		products: new ProductsDSL(app),
		app,
	}
}

export type DSL = ReturnType<typeof createDSL>
