import { ApiProperty } from '@nestjs/swagger'
import { createZodDto } from 'nestjs-zod'
import z from 'zod'
import { ProductDto } from './product.dto.js'

export class ListProductsDto extends createZodDto(
	z.object({
		page: z.coerce.number().int().min(1).default(1).meta({ example: 1 }),
		limit: z.coerce
			.number()
			.int()
			.min(1)
			.max(100)
			.default(20)
			.meta({ example: 20 }),
		name: z.string().trim().min(1).optional().meta({ example: 'Monitor' }),
		sku: z.string().trim().min(1).optional().meta({ example: 'MON-' }),
		description: z
			.string()
			.trim()
			.min(1)
			.optional()
			.meta({ example: 'Full HD' }),
	}),
) {}

export class ListProductsResponseDto {
	@ApiProperty({ type: [ProductDto] })
	products!: ProductDto[]
}
