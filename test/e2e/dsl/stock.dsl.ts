import type { DecreaseStockDto } from '../../../src/modules/inventory/presentation/dto/decrease-stock.dto.js'
import type { IncreaseStockDto } from '../../../src/modules/inventory/presentation/dto/increase-stock.dto.js'
import type { ListStockMovementsDto } from '../../../src/modules/inventory/presentation/dto/list-stock-movements.dto.js'
import { AbstractDSL } from './abstract.dsl.js'

export class StocksDSL extends AbstractDSL {
	getStock(productId: string) {
		return this.req().get(`/v1/stocks/${productId}`).set(this.headers)
	}

	listStockMovements(
		productId: string,
		query: Partial<ListStockMovementsDto> = {},
	) {
		return this.req()
			.get(`/v1/stocks/${productId}/movements`)
			.set(this.headers)
			.query(query)
	}

	increaseStock(productId: string, input: IncreaseStockDto) {
		return this.req()
			.post(`/v1/stocks/${productId}/increase`)
			.set(this.headers)
			.send(input)
	}

	decreaseStock(productId: string, input: DecreaseStockDto) {
		return this.req()
			.post(`/v1/stocks/${productId}/decrease`)
			.set(this.headers)
			.send(input)
	}
}
