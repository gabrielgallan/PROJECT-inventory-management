import { Inject, Injectable } from '@nestjs/common'
import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import type { OrderEntity } from '../../domain/entities/order.entity.js'
import {
	type IOrdersRepository,
	OrdersRepository,
} from '../../domain/repositories/orders.repository.js'

export interface GetOrderUseCaseRequest {
	orderId: string
}

export interface GetOrderUseCaseResponse {
	order: OrderEntity
}

@Injectable()
export class GetOrderUseCase {
	constructor(
		@Inject(OrdersRepository)
		private ordersRepository: IOrdersRepository,
	) {}

	async execute({
		orderId,
	}: GetOrderUseCaseRequest): Promise<GetOrderUseCaseResponse> {
		const order = await this.ordersRepository.findOneById(orderId)

		if (!order) {
			throw new ResourceNotFoundError()
		}

		return { order }
	}
}
