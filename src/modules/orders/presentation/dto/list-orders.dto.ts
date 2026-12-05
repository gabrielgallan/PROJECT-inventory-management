import { createZodDto } from 'nestjs-zod'
import z from 'zod'
import { OrderDto } from './order.dto.js'

export class ListOrdersDto extends createZodDto(
	z.object({
		page: z.coerce.number().int().min(1).default(1).meta({ example: 1 }),
		limit: z.coerce
			.number()
			.int()
			.min(1)
			.max(100)
			.default(20)
			.meta({ example: 20 }),
	}),
) {}

export class ListOrdersResponseDto extends createZodDto(
	z.object({
		orders: z.array(OrderDto.schema),
	}),
) {}
