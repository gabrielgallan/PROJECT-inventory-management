import { Inject, Injectable } from '@nestjs/common'
import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import type { OrderEntity } from '../../domain/entities/order.entity.js'
import {
	type IOrdersRepository,
	OrdersRepository,
} from '../../domain/repositories/orders.repository.js'

export interface ListOrdersUseCaseRequest {
	pagination: PaginationParams
}

export interface ListOrdersUseCaseResponse {
	orders: OrderEntity[]
}

@Injectable()
export class ListOrdersUseCase {
	constructor(
		@Inject(OrdersRepository)
		private ordersRepository: IOrdersRepository,
	) {}

	async execute({
		pagination,
	}: ListOrdersUseCaseRequest): Promise<ListOrdersUseCaseResponse> {
		const { page, limit } = pagination
		if (
			!Number.isSafeInteger(page) ||
			page < 1 ||
			!Number.isSafeInteger(limit) ||
			limit < 1
		) {
			throw new RangeError('Page and limit must be positive integers')
		}

		const orders = await this.ordersRepository.findMany(pagination)

		return { orders }
	}
}
