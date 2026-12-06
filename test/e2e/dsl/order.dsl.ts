import { randomUUID } from 'node:crypto'
import type { CancelOrderDto } from '../../../src/modules/orders/presentation/dto/cancel-order.dto.js'
import type { ListOrdersDto } from '../../../src/modules/orders/presentation/dto/list-orders.dto.js'
import type { PlaceOrderDto } from '../../../src/modules/orders/presentation/dto/place-order.dto.js'
import { AbstractDSL } from './abstract.dsl.js'

interface PlaceOrderOptions {
	// Omit to generate a new key; use null to test a missing header.
	idempotencyKey?: string | null
}

export class OrdersDSL extends AbstractDSL {
	placeOrder(
		placeOrderDto: PlaceOrderDto,
		{ idempotencyKey = randomUUID() }: PlaceOrderOptions = {},
	) {
		const request = this.req().post('/v1/orders').set(this.headers)

		if (idempotencyKey === null) {
			request.unset('Idempotency-Key')
		} else {
			request.set('Idempotency-Key', idempotencyKey)
		}

		return request.send(placeOrderDto)
	}

	getOrder(orderId: string) {
		return this.req().get(`/v1/orders/${orderId}`).set(this.headers)
	}

	listOrders(query: Partial<ListOrdersDto> = {}) {
		return this.req().get('/v1/orders').set(this.headers).query(query)
	}

	cancelOrder(orderId: string, cancelOrderDto: CancelOrderDto = {}) {
		return this.req()
			.patch(`/v1/orders/${orderId}/cancel`)
			.set(this.headers)
			.send(cancelOrderDto)
	}
}
