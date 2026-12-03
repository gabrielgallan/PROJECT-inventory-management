import { IUnitOfWork } from '../../../src/common/domain/unit-of-work.js'

export class MockUnitOfWork implements IUnitOfWork {
	async execute<T>(operation: () => Promise<T>): Promise<T> {
		return operation()
	}
}
