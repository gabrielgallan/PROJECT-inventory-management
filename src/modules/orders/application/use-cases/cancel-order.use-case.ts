import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import {
	type IUnitOfWork,
	UnitOfWork,
} from '../../../../common/application/unit-of-work.js'
import { StockService } from '../../../inventory/application/services/stock.service.js'
import { StockMovementType } from '../../../inventory/domain/entities/stock-movement.entity.js'
import {
	type IOrdersRepository,
	OrdersRepository,
} from '../../domain/repositories/orders.repository.js'

interface CancelOrderUseCaseRequest {
	orderId: string
	reason?: string
}

@Injectable()
export class CancelOrderUseCase {
	constructor(
		@Inject(StockService)
		private stockService: StockService,

		@Inject(OrdersRepository)
		private ordersRepository: IOrdersRepository,

		@Inject(UnitOfWork)
		private unitOfWork: IUnitOfWork,
	) {}

	async execute({ orderId, reason }: CancelOrderUseCaseRequest): Promise<void> {
		await this.unitOfWork.execute(async () => {
			const order = await this.ordersRepository.findOneById(orderId)

			if (!order) {
				throw new ResourceNotFoundError()
			}

			await this.ordersRepository.cancel(order)

			for (const item of order.items) {
				await this.stockService.increaseStock({
					productId: item.productId,
					quantity: item.quantity,
					type: StockMovementType.ORDER_CANCELED,
					orderId: order.id,
					reason,
				})
			}
		})

		return
	}
}
