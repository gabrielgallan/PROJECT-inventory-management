import { Entity } from '../../../../common/domain/entity.js'
import { Optional } from '../../../../common/types/optional.js'

export interface StockMovementEntityProps {
	stockId: string
	orderId: string | null
	type: StockMovementType
	quantity: number
	reason: string | null
	createdAt: Date
}

export enum StockMovementType {
	STOCK_IN,
	STOCK_OUT,
	ORDER_PLACED,
	ORDER_CANCELED,
}

export class StockMovementEntity extends Entity<StockMovementEntityProps> {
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
