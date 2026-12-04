export class EmptyOrderItemsError extends Error {
	constructor() {
		super('Order must contain at least one item!')
	}
}
