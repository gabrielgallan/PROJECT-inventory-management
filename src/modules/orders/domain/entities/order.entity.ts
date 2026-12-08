import { AggregateRoot } from '../../../../common/application/aggregate-root.js'
import { Optional } from '../../../../common/application/types/optional.js'
import { OrderAlreadyCanceledError } from '../errors/order-already-canceled.error.js'
import { OrderItemEntity } from './order-item.entity.js'

export enum OrderStatus {
	CONFIRMED = 'CONFIRMED',
	CANCELED = 'CANCELED',
}

export interface OrderEntityProps {
	idempotencyKey: string
	status: OrderStatus
	total: number
	items: OrderItemEntity[]
	createdAt: Date
	updatedAt: Date
	canceledAt: Date | null
}

export class OrderEntity extends AggregateRoot<OrderEntityProps> {
	get idempotencyKey() {
		return this.props.idempotencyKey
	}

	get status() {
		return this.props.status
	}

	get total() {
		return this.props.total
	}

	get items() {
		return this.props.items
	}

	get createdAt() {
		return this.props.createdAt
	}

	get updatedAt() {
		return this.props.updatedAt
	}

	get canceledAt() {
		return this.props.canceledAt
	}

	cancel() {
		if (this.props.status === OrderStatus.CANCELED) {
			throw new OrderAlreadyCanceledError()
		}

		const now = new Date()
		this.props.status = OrderStatus.CANCELED
		this.props.canceledAt = now
		this.props.updatedAt = now
	}

	static create(
		props: Optional<
			OrderEntityProps,
			'status' | 'createdAt' | 'updatedAt' | 'canceledAt' | 'total'
		>,
		id?: string,
	) {
		const order = new OrderEntity(
			{
				...props,
				total:
					props.total ??
					props.items.reduce((total, item) => total + item.subtotal(), 0),
				status: props.status ?? OrderStatus.CONFIRMED,
				createdAt: props.createdAt ?? new Date(),
				updatedAt: props.updatedAt ?? new Date(),
				canceledAt: props.canceledAt ?? null,
			},
			id,
		)

		return order
	}
}
