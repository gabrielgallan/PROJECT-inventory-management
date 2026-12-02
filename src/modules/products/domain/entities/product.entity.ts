import { Entity } from "../../../../common/domain/entity.js";

export interface ProductEntityProps {
    sku: string
    name: string
    description?: string | null
    price: number
    isActive: boolean
}

export class ProductEntity extends Entity<ProductEntityProps> {
  static create(
      props: ProductEntityProps,
      id?: string
    ) {
      const product = new ProductEntity(
        {
              ...props,
            description: props.description ?? null
        },
        id,
      );

      return product;
    }
}
