import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class ActivateProductDto extends createZodDto(
	z.object({
		productId: z
			.uuid()
			.meta({ example: '019b12a0-7c32-7000-8000-123456789abc' }),
	}),
) {}
