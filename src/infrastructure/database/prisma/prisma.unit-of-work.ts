import { Injectable } from '@nestjs/common'
import type { IUnitOfWork } from '../../../common/application/unit-of-work.js'
import { RetryService } from '../../../common/retry/retry.service.js'
import { Prisma } from './client/client.js'
import { PrismaService } from './prisma.service.js'
import { TransactionContext } from './transaction-context.js'

@Injectable()
export class PrismaUnitOfWork implements IUnitOfWork {
	constructor(
		private readonly prisma: PrismaService,
		private readonly context: TransactionContext,
		private readonly retryService: RetryService,
	) {}

	async execute<T>(callback: () => Promise<T>): Promise<T> {
		if (this.context.isActive()) {
			return callback()
		}

		return this.retryService.executeWithRetry(
			() =>
				this.prisma.$transaction((tx) => {
					return this.context.run(tx, callback)
				}),
			{
				maxRetries: 2,
				baseDelay: 100,
				maxDelay: 1000,
				shouldRetry: (error) => this.isRetryable(error),
			},
		)
	}

	private isRetryable(error: unknown): boolean {
		return (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === 'P2034'
		)
	}
}
