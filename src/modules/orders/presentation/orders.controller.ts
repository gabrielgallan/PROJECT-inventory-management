import {
	BadRequestException,
	Body,
	ConflictException,
	Controller,
	Get,
	Headers,
	HttpCode,
	NotFoundException,
	Param,
	ParseUUIDPipe,
	Patch,
	Post,
	Query,
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiParam,
	ApiTags,
} from '@nestjs/swagger'
import { ResourceNotFoundError } from '../../../common/application/errors/resource-not-found.error.js'
import { Idempotent } from '../../../infrastructure/http/idempotency/idempotent.decorator.js'
import { InsufficientStockError } from '../../inventory/application/errors/insufficient-stock.error.js'
import { InvalidQuantityInputError } from '../../inventory/application/errors/invalid-quantity-input.error.js'
import { EmptyOrderItemsError } from '../application/errors/empty-order-items.error.js'
import { ProductUnavailableError } from '../application/errors/product-unavailable.error.js'
import { CancelOrderUseCase } from '../application/use-cases/cancel-order.use-case.js'
import { GetOrderUseCase } from '../application/use-cases/get-order.use-case.js'
import { ListOrdersUseCase } from '../application/use-cases/list-orders.use-case.js'
import { PlaceOrderUseCase } from '../application/use-cases/place-order.use-case.js'
import { OrderAlreadyCanceledError } from '../domain/errors/order-already-canceled.error.js'
import { CancelOrderDto } from './dto/cancel-order.dto.js'
import { GetOrderDto } from './dto/get-order.dto.js'
import { ListOrdersDto, ListOrdersResponseDto } from './dto/list-orders.dto.js'
import { OrderDto } from './dto/order.dto.js'
import { PlaceOrderDto } from './dto/place-order.dto.js'
import { OrdersPresenter } from './presenters/order.presenter.js'

@ApiTags('Orders')
@Controller('v1/orders')
export class OrdersController {
	constructor(
		private placeOrderUseCase: PlaceOrderUseCase,
		private cancelOrderUseCase: CancelOrderUseCase,
		private getOrderUseCase: GetOrderUseCase,
		private listOrdersUseCase: ListOrdersUseCase,
	) {}

	@Post()
	@HttpCode(201)
	@Idempotent()
	@ApiCreatedResponse({ type: OrderDto })
	@ApiBadRequestResponse()
	@ApiNotFoundResponse()
	@ApiConflictResponse()
	async placeOrder(
		@Headers('Idempotency-Key') idempotencyKey: string,
		@Body() placeOrderDto: PlaceOrderDto,
	): Promise<OrderDto> {
		try {
			const { order } = await this.placeOrderUseCase.execute({
				idempotencyKey,
				...placeOrderDto,
			})

			return OrdersPresenter.toHTTP(order)
		} catch (error: unknown) {
			if (
				error instanceof EmptyOrderItemsError ||
				error instanceof InvalidQuantityInputError
			) {
				throw new BadRequestException(error.message)
			}

			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			if (
				error instanceof ProductUnavailableError ||
				error instanceof InsufficientStockError
			) {
				throw new ConflictException(error.message)
			}

			throw error
		}
	}

	@Patch(':orderId/cancel')
	@ApiParam({ name: 'orderId', type: String, format: 'uuid' })
	@HttpCode(204)
	@ApiNoContentResponse()
	@ApiBadRequestResponse()
	@ApiNotFoundResponse()
	@ApiConflictResponse()
	async cancelOrder(
		@Param('orderId', ParseUUIDPipe) orderId: string,
		@Body() cancelOrderDto: CancelOrderDto,
	): Promise<void> {
		try {
			await this.cancelOrderUseCase.execute({ orderId, ...cancelOrderDto })
		} catch (error: unknown) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			if (error instanceof OrderAlreadyCanceledError) {
				throw new ConflictException(error.message)
			}

			if (error instanceof InvalidQuantityInputError) {
				throw new BadRequestException(error.message)
			}

			throw error
		}
	}

	@Get(':orderId')
	@ApiParam({ name: 'orderId', type: String, format: 'uuid' })
	@HttpCode(200)
	@ApiOkResponse({ type: OrderDto })
	@ApiBadRequestResponse()
	@ApiNotFoundResponse()
	async getOrder(
		@Param('orderId', ParseUUIDPipe) orderId: GetOrderDto['orderId'],
	): Promise<OrderDto> {
		try {
			const { order } = await this.getOrderUseCase.execute({ orderId })

			return OrdersPresenter.toHTTP(order)
		} catch (error: unknown) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}

	@Get()
	@HttpCode(200)
	@ApiOkResponse({ type: ListOrdersResponseDto })
	@ApiBadRequestResponse()
	async listOrders(
		@Query() listOrdersDto: ListOrdersDto,
	): Promise<ListOrdersResponseDto> {
		try {
			const { orders } = await this.listOrdersUseCase.execute({
				pagination: listOrdersDto,
			})

			return { orders: orders.map(OrdersPresenter.toHTTP) }
		} catch (error: unknown) {
			if (error instanceof RangeError) {
				throw new BadRequestException(error.message)
			}

			throw error
		}
	}
}
