import { CategoryDto } from '../dto/category.dto';
import { AppError } from '../errors/AppError';
import { Category } from '../models';
import categoryRepository from '../repositories/category.repository';
import {
  asObject,
  assertHasFields,
  readOptionalString,
  readRequiredString,
} from '../utils/validation';

class CategoryService {
  async list(): Promise<CategoryDto[]> {
    const categories = await categoryRepository.findAll();
    return categories.map((category) => new CategoryDto(category));
  }

  async getById(id: number): Promise<CategoryDto> {
    return new CategoryDto(await this.requireCategory(id));
  }

  async create(payload: unknown): Promise<CategoryDto> {
    const data = asObject(payload);
    const category = await categoryRepository.create({
      name: readRequiredString(data, 'name', { maxLength: 200 }),
      description: readRequiredString(data, 'description', { maxLength: 5000 }),
    });
    return new CategoryDto(category);
  }

  async update(id: number, payload: unknown): Promise<CategoryDto> {
    const category = await this.requireCategory(id);
    const data = asObject(payload);
    assertHasFields(data, ['name', 'description']);

    const name = readOptionalString(data, 'name', { maxLength: 200 });
    const description = readOptionalString(data, 'description', { maxLength: 5000 });
    await categoryRepository.update(category, {
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
    });
    return new CategoryDto(category);
  }

  async delete(id: number): Promise<void> {
    const category = await this.requireCategory(id);
    await categoryRepository.remove(category);
  }

  private async requireCategory(id: number): Promise<Category> {
    const category = await categoryRepository.findById(id);
    if (!category) throw new AppError(404, 'Category not found');
    return category;
  }
}

export default new CategoryService();
