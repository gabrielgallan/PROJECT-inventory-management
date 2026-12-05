import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class PlaceOrderDto extends createZodDto(
	z.object({
		items: z
			.array(
				z.object({
					productId: z
						.uuid()
						.meta({ example: '019b12a0-7c32-7000-8000-123456789abc' }),
					quantity: z
						.number()
						.int()
						.positive()
						.max(2_147_483_647)
						.meta({ example: 2 }),
				}),
			)
			.min(1),
	}),
) {}
