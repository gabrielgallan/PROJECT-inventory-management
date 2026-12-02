import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class CreateProductDto extends createZodDto(
	z.object({
		sku: z
			.string()
			.trim()
			.toUpperCase()
			.min(3)
			.max(64)
			.regex(/^[A-Z0-9_-]+$/),
		name: z.string().trim().min(3).max(128),
		description: z.string().trim().min(1).max(1024).optional(),
		price: z.number().int().min(0).max(2147483_647),
	}),
) {}
