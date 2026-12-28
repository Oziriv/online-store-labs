import {
  Review,
  ReviewAttributes,
  ReviewCreationAttributes,
} from '../models';

class ReviewRepository {
  async findAll(): Promise<Review[]> {
    return Review.findAll({ order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<Review | null> {
    return Review.findByPk(id);
  }

  async create(data: ReviewCreationAttributes): Promise<Review> {
    return Review.create(data);
  }

  async update(review: Review, data: Partial<Pick<ReviewAttributes, 'text'>>): Promise<Review> {
    await review.update(data);
    return review;
  }

  async remove(review: Review): Promise<void> {
    await review.destroy();
  }
}

export default new ReviewRepository();
