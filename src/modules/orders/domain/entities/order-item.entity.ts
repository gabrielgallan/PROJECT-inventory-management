import { Entity } from '../../../../common/application/entity.js'

export interface OrderItemEntityProps {
	productId: string
	quantity: number
	unitPrice: number
}

export class OrderItemEntity extends Entity<OrderItemEntityProps> {
	get productId() {
		return this.props.productId
	}

	get quantity() {
		return this.props.quantity
	}

	get unitPrice() {
		return this.props.unitPrice
	}

	static create(props: OrderItemEntityProps, id?: string) {
		const orderItem = new OrderItemEntity(props, id)

		return orderItem
	}

	subtotal() {
		return this.props.unitPrice * this.props.quantity
	}
}
