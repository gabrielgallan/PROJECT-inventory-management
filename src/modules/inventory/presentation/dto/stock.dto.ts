import { ApiProperty } from '@nestjs/swagger'

export class StockDto {
	@ApiProperty({
		type: String,
		format: 'uuid',
		example: '019b12a0-7c32-7000-8000-123456789abc',
	})
	id!: string

	@ApiProperty({
		type: String,
		format: 'uuid',
		example: '019b12a0-8d43-7000-8000-987654321abc',
	})
	productId!: string

	@ApiProperty({
		type: 'integer',
		minimum: 0,
		description: 'Available stock quantity',
		example: 150,
	})
	quantity!: number

	@ApiProperty({
		type: Date,
		example: '2026-12-03T12:00:00.000Z',
	})
	createdAt!: Date

	@ApiProperty({
		type: Date,
		example: '2026-12-03T15:30:00.000Z',
	})
	updatedAt!: Date
}
