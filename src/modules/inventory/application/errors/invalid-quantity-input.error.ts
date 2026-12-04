export class InvalidQuantityInputError extends Error {
	constructor() {
		super('Quantity input must be a positive integer!')
	}
}
