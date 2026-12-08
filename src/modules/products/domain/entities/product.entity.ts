import { Entity } from '../../../../common/application/entity.js'
import { Optional } from '../../../../common/application/types/optional.js'
import { Sku } from './sku.vo.js'

export interface ProductEntityProps {
	sku: Sku
	name: string
	description: string | null
	price: number
	isActive: boolean
	createdAt: Date
	updatedAt: Date
}

export class ProductEntity extends Entity<ProductEntityProps> {
	static create(
		props: Optional<
			ProductEntityProps,
			'createdAt' | 'updatedAt' | 'description' | 'isActive'
		>,
		id?: string,
	) {
		const product = new ProductEntity(
			{
				...props,
				description: props.description ?? null,
				isActive: props.isActive ?? true,
				createdAt: props.createdAt ?? new Date(),
				updatedAt: props.updatedAt ?? new Date(),
			},
			id,
		)

		return product
	}

	get sku() {
		return this.props.sku
	}

	get name() {
		return this.props.name
	}

	get description() {
		return this.props.description
	}

	get price() {
		return this.props.price
	}

	get isActive() {
		return this.props.isActive
	}

	get createdAt() {
		return this.props.createdAt
	}

	get updatedAt() {
		return this.props.updatedAt
	}

	set name(name: string) {
		this.props.name = name
		this.touch()
	}

	set description(description: string | null) {
		this.props.description = description
		this.touch()
	}

	set price(price: number) {
		this.props.price = price
		this.touch()
	}

	deactivate() {
		this.props.isActive = false
		this.touch()
	}

	activate() {
		this.props.isActive = true
		this.touch()
	}

	private touch() {
		this.props.updatedAt = new Date()
	}
}
