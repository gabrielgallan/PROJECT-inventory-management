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
			.regex(/^[A-Z0-9_-]+$/)
			.meta({ example: 'MON-LG-24' }),
		name: z
			.string()
			.trim()
			.min(3)
			.max(128)
			.meta({ example: 'LG 24-inch Monitor' }),
		description: z
			.string()
			.trim()
			.min(1)
			.max(1024)
			.optional()
			.meta({ example: 'Full HD IPS monitor with HDMI connectivity' }),
		price: z.number().int().min(0).max(2147483_647).meta({
			description: 'Product price in cents',
			example: 89900,
		}),
	}),
) {}
