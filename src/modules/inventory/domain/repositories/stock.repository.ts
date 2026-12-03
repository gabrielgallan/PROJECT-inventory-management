import { StockEntity } from '../entities/stock.entity.js'

export interface IStockRepository {
	create(stock: StockEntity): Promise<StockEntity>
	findByProductId(productId: string): Promise<StockEntity | null>
	increase(stockId: string, quantity: number): Promise<void>
	decrease(stockId: string, quantity: number): Promise<boolean>
}

export const StockRepository = Symbol.for('inventory:IStockRepository')
