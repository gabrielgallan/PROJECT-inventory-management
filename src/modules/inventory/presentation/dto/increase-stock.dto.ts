import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class IncreaseStockDto extends createZodDto(
	z.object({
		quantity: z.number().int(),
		reason: z.string().optional(),
	}),
) {}
