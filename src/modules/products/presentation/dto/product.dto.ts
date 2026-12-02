import { ApiProperty } from '@nestjs/swagger'

export class ProductDto {
	@ApiProperty({
		type: String,
		format: 'uuid',
		example: '019b12a0-7c32-7000-8000-123456789abc',
	})
	id!: string

	@ApiProperty({
		type: String,
		example: 'MON-LG-24',
	})
	sku!: string

	@ApiProperty({
		type: String,
		example: 'LG 24-inch Monitor',
	})
	name!: string

	@ApiProperty({
		type: String,
		nullable: true,
		example: 'Full HD IPS monitor with HDMI connectivity',
	})
	description!: string | null

	@ApiProperty({
		type: 'integer',
		minimum: 0,
		description: 'Product price in cents',
		example: 89900,
	})
	price!: number

	@ApiProperty({
		type: Boolean,
		example: true,
	})
	isActive!: boolean

	@ApiProperty({
		type: Date,
		example: '2026-11-25T12:00:00.000Z',
	})
	createdAt!: Date

	@ApiProperty({
		type: Date,
		example: '2026-11-25T15:30:00.000Z',
	})
	updatedAt!: Date
}
