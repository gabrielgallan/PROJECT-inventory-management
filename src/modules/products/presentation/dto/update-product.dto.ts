import { createZodDto } from 'nestjs-zod'
import z from 'zod'

export class UpdateProductDto extends createZodDto(
	z.object({
		name: z.string().trim().min(3).max(128).optional(),
		description: z.string().trim().min(1).max(1024).nullable().optional(),
		price: z.number().int().min(0).max(2147483_647).optional(),
	}),
) {}
