export const UnitOfWork = Symbol.for('domain:UnitOfWork')

export interface IUnitOfWork {
	execute<T>(operation: () => Promise<T>): Promise<T>
}
