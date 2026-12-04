import {
	Body,
	ConflictException,
	Controller,
	Get,
	HttpCode,
	NotFoundException,
	Param,
	ParseUUIDPipe,
	Post,
	Query,
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ResourceNotFoundError } from '../../../common/domain/errors/resource-not-found.error.js'
import { DecreaseStockUseCase } from '../application/use-cases/decrease-stock.use-case.js'
import { InsufficientStockError } from '../application/use-cases/errors/insufficient-stock.error.js'
import { GetStockUseCase } from '../application/use-cases/get-stock.use-case.js'
import { IncreaseStockUseCase } from '../application/use-cases/increase-stock.use-case.js'
import { ListStockMovementsUseCase } from '../application/use-cases/list-stock-movements.use-case.js'
import { DecreaseStockDto } from './dto/decrease-stock.dto.js'
import { IncreaseStockDto } from './dto/increase-stock.dto.js'
import { ListStockMovementsDto } from './dto/list-stock-movements.dto.js'
import { StocksPresenter } from './presenters/stock.presenter.js'
import { StockMovementsPresenter } from './presenters/stock-movement.presenter.js'

@ApiTags('Inventory')
@Controller('v1/stocks')
export class StockController {
	constructor(
		private increaseStockUseCase: IncreaseStockUseCase,
		private decreaseStockUseCase: DecreaseStockUseCase,
		private getStockUseCase: GetStockUseCase,
		private listStockMovementsUseCase: ListStockMovementsUseCase,
	) {}

	@Post('/:productId/increase')
	@HttpCode(204)
	async increaseStock(
		@Param('productId', ParseUUIDPipe) productId: string,
		@Body() increaseStockDto: IncreaseStockDto,
	) {
		try {
			await this.increaseStockUseCase.execute({
				productId,
				...increaseStockDto,
			})

			return
		} catch (error) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}

	@Post('/:productId/decrease')
	@HttpCode(204)
	async decreaseStock(
		@Param('productId', ParseUUIDPipe) productId: string,
		@Body() decreaseStockDto: DecreaseStockDto,
	) {
		try {
			await this.decreaseStockUseCase.execute({
				productId,
				...decreaseStockDto,
			})

			return
		} catch (error) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			if (error instanceof InsufficientStockError) {
				throw new ConflictException(error.message)
			}

			throw error
		}
	}

	@Get('/:productId')
	@HttpCode(200)
	async getStock(@Param('productId', ParseUUIDPipe) productId: string) {
		try {
			const { stock } = await this.getStockUseCase.execute({
				productId,
			})

			return StocksPresenter.toHTTP(stock)
		} catch (error) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}

	@Get('/:productId/movements')
	@HttpCode(200)
	async listStockMovements(
		@Param('productId', ParseUUIDPipe) productId: string,
		@Query() listStockMovementsDto: ListStockMovementsDto,
	) {
		try {
			const { stockMovements } = await this.listStockMovementsUseCase.execute({
				productId,
				pagination: listStockMovementsDto,
			})

			return stockMovements.map(StockMovementsPresenter.toHTTP)
		} catch (error) {
			if (error instanceof ResourceNotFoundError) {
				throw new NotFoundException(error.message)
			}

			throw error
		}
	}
}
