import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class OrderItemDto extends createZodDto(
	z.object({
		id: z.uuid(),
		productId: z.uuid(),
		quantity: z.number().int().positive(),
		unitPrice: z
			.number()
			.int()
			.min(0)
			.meta({ description: 'Unit price at purchase in cents', example: 1_000 }),
	}),
) {}
