export class ProductUnavailableError extends Error {
	constructor() {
		super('Product is unavailable!')
	}
}
