import {
  Product,
  ProductAttributes,
  ProductCreationAttributes,
} from '../models';

type ProductUpdatable = Partial<
  Pick<
    ProductAttributes,
    'name' | 'image' | 'description' | 'price' | 'category_id' | 'stock_quantity'
  >
>;

class ProductRepository {
  async findAll(): Promise<Product[]> {
    return Product.findAll({ order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<Product | null> {
    return Product.findByPk(id);
  }

  async create(data: ProductCreationAttributes): Promise<Product> {
    return Product.create(data);
  }

  async update(product: Product, data: ProductUpdatable): Promise<Product> {
    await product.update(data);
    return product;
  }

  async remove(product: Product): Promise<void> {
    await product.destroy();
  }
}

export default new ProductRepository();
