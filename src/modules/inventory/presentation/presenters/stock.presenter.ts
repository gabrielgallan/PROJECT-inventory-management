import { StockEntity } from '../../domain/entities/stock.entity.js'
import { StockDto } from '../dto/stock.dto.js'

export class StocksPresenter {
	static toHTTP(stock: StockEntity): StockDto {
		return {
			id: stock.id,
			productId: stock.productId,
			quantity: stock.quantity,
			createdAt: stock.createdAt,
			updatedAt: stock.updatedAt,
		}
	}
}
