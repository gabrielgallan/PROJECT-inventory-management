import { Injectable } from '@nestjs/common'
import type { IUnitOfWork } from '../../../common/application/unit-of-work.js'
import { Prisma } from './client/client.js'
import { PrismaService } from './prisma.service.js'
import { TransactionContext } from './transaction-context.js'

@Injectable()
export class PrismaUnitOfWork implements IUnitOfWork {
	private readonly maxAttempts = 3
	private readonly baseDelay = 100

	constructor(
		private readonly prisma: PrismaService,
		private readonly context: TransactionContext,
	) {}

	async execute<T>(callback: () => Promise<T>): Promise<T> {
		if (this.context.isActive()) {
			return callback()
		}

		for (let attempt = 1; ; attempt++) {
			try {
				return await this.prisma.$transaction(async (tx) => {
					return this.context.run(tx, callback)
				})
			} catch (error: unknown) {
				if (!this.isRetryable(error) || attempt >= this.maxAttempts) {
					throw error
				}

				const delay = this.baseDelay * 2 ** (attempt - 1)
				const jitter = Math.random() * this.baseDelay

				await new Promise((resolve) => setTimeout(resolve, delay + jitter))
			}
		}
	}

	private isRetryable(error: unknown): boolean {
		return (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === 'P2034'
		)
	}
}
