import { ApiProperty } from '@nestjs/swagger'
import { StockMovementType } from '../../domain/entities/stock-movement.entity.js'

export class StockMovementDto {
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
	stockId!: string

	@ApiProperty({
		type: String,
		format: 'uuid',
		nullable: true,
		description: 'Order associated with the stock movement',
		example: null,
	})
	orderId!: string | null

	@ApiProperty({
		enum: StockMovementType,
		enumName: 'StockMovementType',
		example: StockMovementType.STOCK_IN,
	})
	type!: StockMovementType

	@ApiProperty({
		type: 'integer',
		minimum: 1,
		description: 'Quantity of units moved',
		example: 10,
	})
	quantity!: number

	@ApiProperty({
		type: String,
		nullable: true,
		example: 'Supplier delivery',
	})
	reason!: string | null

	@ApiProperty({
		type: Date,
		example: '2026-12-03T12:00:00.000Z',
	})
	createdAt!: Date
}
