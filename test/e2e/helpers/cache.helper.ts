import type { ICacheService } from '../../../src/infrastructure/cache/cache.interface.js'

export async function clearOrderIdempotencyCache(
	cache: ICacheService,
	idempotencyKey: string,
) {
	await cache.delete(`idempotency:POST:/v1/orders:${idempotencyKey}`)
}
