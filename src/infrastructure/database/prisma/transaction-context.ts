import { AsyncLocalStorage } from 'node:async_hooks'
import { Injectable } from '@nestjs/common'
import type { Prisma } from './client/client.js'

@Injectable()
export class TransactionContext {
	private readonly storage = new AsyncLocalStorage<Prisma.TransactionClient>()

	get current(): Prisma.TransactionClient | undefined {
		return this.storage.getStore()
	}

	run<T>(
		transaction: Prisma.TransactionClient,
		operation: () => Promise<T>,
	): Promise<T> {
		return this.storage.run(transaction, operation)
	}

	isActive(): boolean {
		return this.storage.getStore() !== undefined
	}
}
