export class ProductAlreadyRegisteredError extends Error {
	constructor() {
		super('Another product with same SKU is already registered!')
	}
}
