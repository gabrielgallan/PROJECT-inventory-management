import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class CancelOrderDto extends createZodDto(
	z.object({
		reason: z
			.string()
			.optional()
			.meta({ example: 'Customer requested cancellation' }),
	}),
) {}
