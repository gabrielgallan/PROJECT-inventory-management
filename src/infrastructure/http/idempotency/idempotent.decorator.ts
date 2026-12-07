import { applyDecorators, UseInterceptors } from '@nestjs/common'
import { ApiHeader } from '@nestjs/swagger'
import { IdempotencyInterceptor } from './idempotency.interceptor.js'

export function Idempotent() {
	return applyDecorators(
		UseInterceptors(IdempotencyInterceptor),
		ApiHeader({
			name: 'Idempotency-Key',
			required: true,
			description: 'Unique identifier for the operation',
		}),
	)
}
