import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js'
import { ProductEntity } from '../../domain/entities/product.entity.js'
import { IProductsRepository } from '../../domain/repositories/product.repository.js'
import { PrismaProductsMapper } from '../mappers/prisma.products.mapper.js'

@Injectable()
export class PrismaProductsRepository implements IProductsRepository {
	constructor(private prismaService: PrismaService) {}

	async create(product: ProductEntity) {
		const persisted = await this.prismaService.product.create({
			data: PrismaProductsMapper.toPrisma(product),
		})

		return PrismaProductsMapper.toDomain(persisted)
	}

	async findOneBySku(sku: string) {
		const product = await this.prismaService.product.findUnique({
			where: {
				sku,
			},
		})

		if (!product) return null

		return PrismaProductsMapper.toDomain(product)
	}

	async findOneById(id: string) {
		const product = await this.prismaService.product.findUnique({
			where: {
				id,
			},
		})

		if (!product) return null

		return PrismaProductsMapper.toDomain(product)
	}

	async save(product: ProductEntity) {
		const updatedProduct = await this.prismaService.product.update({
			where: {
				id: product.id,
			},
			data: PrismaProductsMapper.toPrisma(product),
		})

		return PrismaProductsMapper.toDomain(updatedProduct)
	}
}
