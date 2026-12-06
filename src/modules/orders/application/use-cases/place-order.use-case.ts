import { randomUUID } from 'node:crypto'
import { Inject, Injectable } from '@nestjs/common'
import { ProductUnavailableError } from '../../../../common/domain/errors/product-unavailable.error.js'
import {
	type IUnitOfWork,
	UnitOfWork,
} from '../../../../common/domain/unit-of-work.js'
import { StockService } from '../../../inventory/application/services/stock.service.js'
import { StockMovementType } from '../../../inventory/domain/entities/stock-movement.entity.js'
import { ProductsService } from '../../../products/application/services/products.service.js'
import { OrderEntity } from '../../domain/entities/order.entity.js'
import { OrderItemEntity } from '../../domain/entities/order-item.entity.js'
import {
	type IOrdersRepository,
	OrdersRepository,
} from '../../domain/repositories/orders.repository.js'
import { EmptyOrderItemsError } from '../errors/empty-order-items.error.js'

interface PlaceOrderUseCaseRequest {
	idempotencyKey: string
	items: {
		productId: string
		quantity: number
	}[]
}

interface PlaceOrderUseCaseResponse {
	order: OrderEntity
}

@Injectable()
export class PlaceOrderUseCase {
	constructor(
		@Inject(StockService)
		private stockService: StockService,

		@Inject(ProductsService)
		private productsService: ProductsService,

		@Inject(OrdersRepository)
		private ordersRepository: IOrdersRepository,

		@Inject(UnitOfWork)
		private unitOfWork: IUnitOfWork,
	) {}

	async execute({
		idempotencyKey,
		items,
	}: PlaceOrderUseCaseRequest): Promise<PlaceOrderUseCaseResponse> {
		if (items.length === 0) {
			throw new EmptyOrderItemsError()
		}

		return this.unitOfWork.execute(async () => {
			const orderId = randomUUID()
			const orderItems: OrderItemEntity[] = []

			const orderAlreadyCreated =
				await this.ordersRepository.findOneByIdempotencyKey(idempotencyKey)

			if (orderAlreadyCreated) {
				return {
					order: orderAlreadyCreated,
				}
			}

			for (const item of items) {
				const product = await this.productsService.findById(item.productId)

				if (!product?.isActive) {
					throw new ProductUnavailableError()
				}

				await this.stockService.decreaseStock({
					productId: item.productId,
					quantity: item.quantity,
					type: StockMovementType.ORDER_PLACED,
					orderId,
				})

				orderItems.push(
					OrderItemEntity.create({
						productId: product.id,
						quantity: item.quantity,
						unitPrice: product.price,
					}),
				)
			}

			const order = OrderEntity.create(
				{ idempotencyKey, items: orderItems },
				orderId,
			)

			await this.ordersRepository.create(order)

			return {
				order,
			}
		})
	}
}
