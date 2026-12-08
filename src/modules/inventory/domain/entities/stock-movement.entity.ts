import { Entity } from '../../../../common/application/entity.js'
import { Optional } from '../../../../common/application/types/optional.js'

export interface StockMovementEntityProps {
	stockId: string
	orderId: string | null
	type: StockMovementType
	quantity: number
	reason: string | null
	createdAt: Date
}

export enum StockMovementType {
	STOCK_IN = 'STOCK_IN',
	STOCK_OUT = 'STOCK_OUT',
	ORDER_PLACED = 'ORDER_PLACED',
	ORDER_CANCELED = 'ORDER_CANCELED',
}

export class StockMovementEntity extends Entity<StockMovementEntityProps> {
	get stockId() {
		return this.props.stockId
	}

	get orderId() {
		return this.props.orderId
	}

	get type() {
		return this.props.type
	}
	get quantity() {
		return this.props.quantity
	}
	get reason() {
		return this.props.reason
	}

	get createdAt() {
		return this.props.createdAt
	}

	static create(
		props: Optional<
			StockMovementEntityProps,
			'orderId' | 'reason' | 'createdAt'
		>,
		id?: string,
	) {
		const stockMovement = new StockMovementEntity(
			{
				...props,
				orderId: props.orderId ?? null,
				reason: props.reason ?? null,
				createdAt: props.createdAt ?? new Date(),
			},
			id,
		)

		return stockMovement
	}
}
