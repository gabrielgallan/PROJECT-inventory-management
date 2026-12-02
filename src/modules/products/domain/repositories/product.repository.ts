import { ProductEntity } from "../entities/product.entity.js";

export interface IProductsRepository {
  create(product: ProductEntity): Promise<ProductEntity>
}

export const ProductsRepository = Symbol.for('product:IProductRepository');
