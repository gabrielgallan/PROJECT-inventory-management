import { Injectable } from '@nestjs/common'
import { IUnitOfWork } from '../../../common/domain/unit-of-work.js'
import { PrismaService } from './prisma.service.js'
import { TransactionContext } from './transaction-context.js'

@Injectable()
export class PrismaUnitOfWork implements IUnitOfWork {
	constructor(
		private readonly prisma: PrismaService,
		private readonly context: TransactionContext,
	) {}

	async execute<T>(operation: () => Promise<T>): Promise<T> {
		if (this.context.current) {
			return operation()
		}

		return this.prisma.$transaction(
			async (tx) => {
				return this.context.run(tx, operation)
			},
			{
				maxWait: 15_000,
				timeout: 10_000,
			},
		)
	}
}
