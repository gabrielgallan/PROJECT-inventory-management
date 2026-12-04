export class OrderAlreadyCanceledError extends Error {
	constructor() {
		super('Order is already canceled!')
	}
}
