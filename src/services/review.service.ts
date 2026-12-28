import { ReviewDto } from '../dto/review.dto';
import { AppError } from '../errors/AppError';
import { Review } from '../models';
import productRepository from '../repositories/product.repository';
import reviewRepository from '../repositories/review.repository';
import { AuthUser } from '../types/auth';
import {
  asObject,
  assertHasFields,
  readOptionalString,
  readRequiredInteger,
  readRequiredString,
} from '../utils/validation';

class ReviewService {
  async list(): Promise<ReviewDto[]> {
    const reviews = await reviewRepository.findAll();
    return reviews.map((review) => new ReviewDto(review));
  }

  async getById(id: number): Promise<ReviewDto> {
    return new ReviewDto(await this.requireReview(id));
  }

  async create(payload: unknown, actor: AuthUser): Promise<ReviewDto> {
    const data = asObject(payload);
    const productId = readRequiredInteger(data, 'product_id', { min: 1 });
    const text = readRequiredString(data, 'text', { maxLength: 5000 });
    if (!(await productRepository.findById(productId))) {
      throw new AppError(400, 'Указанный товар не найден');
    }
    const review = await reviewRepository.create({
      product_id: productId,
      user_id: actor.id,
      text,
    });
    return new ReviewDto(review);
  }

  async update(id: number, payload: unknown, actor: AuthUser): Promise<ReviewDto> {
    const review = await this.requireReview(id);
    this.assertAuthorOrAdmin(review, actor);
    const data = asObject(payload);
    assertHasFields(data, ['text']);
    const text = readOptionalString(data, 'text', { maxLength: 5000 });
    if (text !== undefined) await reviewRepository.update(review, { text });
    return new ReviewDto(review);
  }

  async delete(id: number, actor: AuthUser): Promise<void> {
    const review = await this.requireReview(id);
    this.assertAuthorOrAdmin(review, actor);
    await reviewRepository.remove(review);
  }

  private assertAuthorOrAdmin(review: Review, actor: AuthUser): void {
    if (review.user_id !== actor.id && actor.role !== 'ADMIN') {
      throw new AppError(403, 'Можно изменять только свой отзыв');
    }
  }

  private async requireReview(id: number): Promise<Review> {
    const review = await reviewRepository.findById(id);
    if (!review) throw new AppError(404, 'Review not found');
    return review;
  }
}

export default new ReviewService();
