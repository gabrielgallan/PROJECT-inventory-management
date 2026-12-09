import { setTimeout } from 'node:timers/promises'
import { Injectable, Logger } from '@nestjs/common'
import { EnvService } from '../../infrastructure/env/env.service.js'
import type { RetryOptions } from './retry.interface.js'

@Injectable()
export class RetryService {
	private readonly logger = new Logger(RetryService.name)

	constructor(private envService: EnvService) {}

	private readonly defaultOptions: RetryOptions = {
		maxRetries: 3,
		baseDelay: 1000,
		maxDelay: 30000,
		backoffMultiplier: 2,
		jitter: true,
	}

	async executeWithRetry<T>(
		operation: () => Promise<T>,
		options: Partial<RetryOptions> = {},
	): Promise<T> {
		const config = { ...this.defaultOptions, ...options }

		const startTime = Date.now()

		for (let attempt = 0; ; attempt++) {
			try {
				this.logger.debug(`Attempt ${attempt + 1} of ${config.maxRetries + 1}`)

				const result = await operation()

				this.logger.debug(`Operation succeeded in ${Date.now() - startTime}ms`)

				return result
			} catch (error: unknown) {
				const message = error instanceof Error ? error.message : String(error)

				const exhausted = attempt >= config.maxRetries
				const retryable = config.shouldRetry?.(error) ?? true

				if (exhausted || !retryable) {
					if (this.envService.get('NODE_ENV') !== 'test') {
						this.logger.error(`Operation failed: ${message}`)
					}

					throw error
				}

				const delay = this.calculateDelay(attempt, config)

				this.logger.warn(
					`Attempt ${attempt + 1} failed: ${message}. Retrying in ${delay}ms`,
				)

				await setTimeout(delay)
			}
		}
	}

	private calculateDelay(attempt: number, options: RetryOptions): number {
		const delay = Math.min(
			options.baseDelay * options.backoffMultiplier ** attempt,
			options.maxDelay,
		)

		return options.jitter
			? Math.floor(delay * (0.5 + Math.random() * 0.5))
			: delay
	}
}
