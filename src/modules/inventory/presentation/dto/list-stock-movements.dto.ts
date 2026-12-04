import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class ListStockMovementsDto extends createZodDto(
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
