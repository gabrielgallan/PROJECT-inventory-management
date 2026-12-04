import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class DecreaseStockDto extends createZodDto(
	z.object({
		quantity: z.number().int(),
		reason: z.string().optional(),
	}),
) {}
