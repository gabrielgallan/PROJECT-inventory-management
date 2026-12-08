import { IUnitOfWork } from '../../../src/common/core/unit-of-work.js'

export class MockUnitOfWork implements IUnitOfWork {
	async execute<T>(operation: () => Promise<T>): Promise<T> {
		return operation()
	}
}
