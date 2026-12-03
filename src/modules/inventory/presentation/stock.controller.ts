import {
	Body,
	Controller,
	HttpCode,
	NotFoundException,
	Param,
	Post,
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ResourceNotFoundError } from '../../../common/domain/errors/resource-not-found.error.js'
import { IncreaseStockUseCase } from '../application/use-cases/increase-stock.use-case.js'
import { IncreaseStockDto } from './dto/increase-stock.dto.js'

@ApiTags('Inventory')
@Controller('v1/stock')
export class StockController {
	constructor(private increaseStockUseCase: IncreaseStockUseCase) {}

	@Post('/:productId/increase')
	@HttpCode(200)
	async increaseStock(
		@Param('productId') productId: string,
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
}
