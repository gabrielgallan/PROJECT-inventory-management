import { ProductEntity } from '../../domain/entities/product.entity.js'
import { IProductsRepository } from '../../domain/repositories/product.repository.js'

interface CreateProductUseCaseRequest {
    sku: string
    name: string,
    isActive: boolean,
    price: number
}

interface CreateProductUseCaseResponse {
    product: ProductEntity
}

export class CreateProductUseCase {
  constructor(private productsRepository: IProductsRepository) {}

    async execute({
        sku,
        name,
        isActive,
        price
    }: CreateProductUseCaseRequest): Promise<CreateProductUseCaseResponse> {
        const product = ProductEntity.create({
            sku,
            name,
            isActive,
            price,
        })

        await this.productsRepository.create(product)

        return {
            product
        }
    }
}
