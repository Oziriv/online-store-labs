import { UploadedFile } from 'express-fileupload';
import { ProductDto } from '../dto/product.dto';
import { AppError } from '../errors/AppError';
import { Product, ProductAttributes } from '../models';
import categoryRepository from '../repositories/category.repository';
import productRepository from '../repositories/product.repository';
import {
  asObject,
  assertHasFields,
  readOptionalInteger,
  readOptionalNullableId,
  readOptionalNumber,
  readOptionalString,
  readRequiredNumber,
  readRequiredString,
} from '../utils/validation';
import uploadService from './upload.service';

const PRODUCT_FIELDS = [
  'name',
  'image',
  'description',
  'price',
  'category_id',
  'stock_quantity',
] as const;

class ProductService {
  async list(): Promise<ProductDto[]> {
    const products = await productRepository.findAll();
    return products.map((product) => new ProductDto(product));
  }

  async getById(id: number): Promise<ProductDto> {
    return new ProductDto(await this.requireProduct(id));
  }

  async create(payload: unknown, imageFile?: UploadedFile): Promise<ProductDto> {
    const data = asObject(payload);
    const name = readRequiredString(data, 'name', { maxLength: 200 });
    const description = readRequiredString(data, 'description', { maxLength: 5000 });
    const price = readRequiredNumber(data, 'price', { min: 0 });
    const categoryId = readOptionalNullableId(data, 'category_id');
    const stockQuantity = readOptionalInteger(data, 'stock_quantity', { min: 0 });
    const image = readOptionalString(data, 'image', { maxLength: 500 });
    await this.assertCategoryExists(categoryId);

    let savedImage: string | undefined;
    let product: Product;
    try {
      if (imageFile) savedImage = await uploadService.saveImage(imageFile, 'product');
      product = await productRepository.create({
        name,
        description,
        price,
        image: savedImage ?? image ?? '/uploads/default-product.svg',
        category_id: categoryId ?? null,
        stock_quantity: stockQuantity ?? 0,
      });
    } catch (error) {
      if (savedImage) await uploadService.removeImage(savedImage);
      throw error;
    }
    return new ProductDto(product);
  }

  async update(id: number, payload: unknown, imageFile?: UploadedFile): Promise<ProductDto> {
    const product = await this.requireProduct(id);
    const data = asObject(payload);
    assertHasFields(data, PRODUCT_FIELDS);

    const updates: Partial<ProductAttributes> = {};
    const name = readOptionalString(data, 'name', { maxLength: 200 });
    const description = readOptionalString(data, 'description', { maxLength: 5000 });
    const price = readOptionalNumber(data, 'price', { min: 0 });
    const categoryId = readOptionalNullableId(data, 'category_id');
    const stockQuantity = readOptionalInteger(data, 'stock_quantity', { min: 0 });
    const image = readOptionalString(data, 'image', { maxLength: 500 });
    await this.assertCategoryExists(categoryId);

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = price;
    if (categoryId !== undefined) updates.category_id = categoryId;
    if (stockQuantity !== undefined) updates.stock_quantity = stockQuantity;
    if (image !== undefined) updates.image = image;

    const previousImage = product.image;
    let savedImage: string | undefined;
    if (imageFile) {
      savedImage = await uploadService.saveImage(imageFile, 'product');
      updates.image = savedImage;
    }

    try {
      await productRepository.update(product, updates);
    } catch (error) {
      if (savedImage) await uploadService.removeImage(savedImage);
      throw error;
    }
    if (updates.image !== undefined && updates.image !== previousImage) {
      await uploadService.removeImage(previousImage);
    }
    return new ProductDto(product);
  }

  async delete(id: number): Promise<void> {
    const product = await this.requireProduct(id);
    const image = product.image;
    await productRepository.remove(product);
    await uploadService.removeImage(image);
  }

  private async requireProduct(id: number): Promise<Product> {
    const product = await productRepository.findById(id);
    if (!product) throw new AppError(404, 'Product not found');
    return product;
  }

  private async assertCategoryExists(categoryId: number | null | undefined): Promise<void> {
    if (categoryId === undefined || categoryId === null) return;
    if (!(await categoryRepository.findById(categoryId))) {
      throw new AppError(400, 'Указанная категория не найдена');
    }
  }
}

export default new ProductService();
