export class Sku {
	private constructor(public readonly value: string) {}

	static create(value: string): Sku {
		const normalized = value.trim().toUpperCase()

		if (!/^[A-Z0-9_-]{3,64}$/.test(normalized)) {
			throw new Error('Invalid SKU')
		}

		return new Sku(normalized)
	}

	equals(other: Sku): boolean {
		return this.value === other.value
	}

	toString(): string {
		return this.value
	}
}
