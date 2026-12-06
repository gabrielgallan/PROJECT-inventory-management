import {
	BadRequestException,
	CallHandler,
	ExecutionContext,
	Inject,
	Injectable,
	Logger,
	NestInterceptor,
} from '@nestjs/common'
import { mergeMap, Observable, of } from 'rxjs'
import {
	CacheService,
	type ICacheService,
} from '../../infrastructure/cache/cache.interface.js'

interface IdempotencyCacheRecord {
	response: unknown
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
	private logger = new Logger(IdempotencyInterceptor.name)

	constructor(
		@Inject(CacheService)
		private cacheService: ICacheService,
	) {}

	async intercept(
		context: ExecutionContext,
		next: CallHandler,
	): Promise<Observable<unknown>> {
		const request = context.switchToHttp().getRequest()
		const idempotencyKey = request.headers['idempotency-key']

		if (
			typeof idempotencyKey !== 'string' ||
			!idempotencyKey.trim() ||
			idempotencyKey.length > 255
		) {
			throw new BadRequestException('Invalid or missing Idempotency-Key header')
		}

		const cacheKey = `idempotency:${request.method}:${request.path}:${idempotencyKey}`

		try {
			const cachedHit = await this.cacheService.get(cacheKey)

			if (cachedHit) {
				const cacheData = JSON.parse(cachedHit) as IdempotencyCacheRecord

				return of(cacheData.response)
			}
		} catch (error) {
			this.logger.warn('Failed to read idempotency cache')
		}

		return next.handle().pipe(
			mergeMap(async (response) => {
				try {
					await this.cacheService.set(
						cacheKey,
						JSON.stringify({ response }),
						86400,
					)
				} catch (error) {
					this.logger.warn('Failed to write idempotency cache')
				}

				return response
			}),
		)
	}
}
