import { createZodDto } from 'nestjs-zod'
import z from 'zod'
import { OrderStatus } from '../../domain/entities/order.entity.js'
import { OrderItemDto } from './order-item.dto.js'

export class OrderDto extends createZodDto(
	z.object({
		id: z.uuid(),
		status: z.enum(OrderStatus),
		total: z
			.number()
			.int()
			.min(0)
			.meta({ description: 'Order total in cents', example: 2_000 }),
		items: z.array(OrderItemDto.schema),
		createdAt: z.iso.datetime(),
		updatedAt: z.iso.datetime(),
		canceledAt: z.iso.datetime().nullable(),
	}),
) {}
