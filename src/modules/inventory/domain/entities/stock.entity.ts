import { Entity } from '../../../../common/application/entity.js'
import { Optional } from '../../../../common/application/types/optional.js'

export interface StockEntityProps {
	productId: string
	quantity: number
	createdAt: Date
	updatedAt: Date
}

export class StockEntity extends Entity<StockEntityProps> {
	get productId() {
		return this.props.productId
	}

	get quantity() {
		return this.props.quantity
	}

	get createdAt() {
		return this.props.createdAt
	}
	get updatedAt() {
		return this.props.updatedAt
	}

	static create(
		props: Optional<StockEntityProps, 'quantity' | 'createdAt' | 'updatedAt'>,
		id?: string,
	) {
		const stock = new StockEntity(
			{
				...props,
				quantity: props.quantity ?? 0,
				createdAt: props.createdAt ?? new Date(),
				updatedAt: props.updatedAt ?? new Date(),
			},
			id,
		)

		return stock
	}

	increase(quantity: number): void {
		this.props.quantity += quantity
		this.touch()
	}

	decrease(quantity: number): void {
		this.props.quantity -= quantity
		this.touch()
	}

	private touch() {
		this.props.updatedAt = new Date()
	}
}
