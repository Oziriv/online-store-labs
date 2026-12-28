import {
  Category,
  CategoryAttributes,
  CategoryCreationAttributes,
} from '../models';

class CategoryRepository {
  async findAll(): Promise<Category[]> {
    return Category.findAll({ order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<Category | null> {
    return Category.findByPk(id);
  }

  async create(data: CategoryCreationAttributes): Promise<Category> {
    return Category.create(data);
  }

  async update(
    category: Category,
    data: Partial<Pick<CategoryAttributes, 'name' | 'description'>>,
  ): Promise<Category> {
    await category.update(data);
    return category;
  }

  async remove(category: Category): Promise<void> {
    await category.destroy();
  }
}

export default new CategoryRepository();
