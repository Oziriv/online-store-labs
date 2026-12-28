import {
  User,
  UserAttributes,
  UserCreationAttributes,
} from '../models';

class UserRepository {
  async findAll(): Promise<User[]> {
    return User.findAll({ order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<User | null> {
    return User.findByPk(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email } });
  }

  async findByActivationLink(link: string): Promise<User | null> {
    return User.findOne({ where: { activationLink: link } });
  }

  async findByResetToken(token: string): Promise<User | null> {
    return User.findOne({ where: { resetToken: token } });
  }

  async create(data: UserCreationAttributes): Promise<User> {
    return User.create(data);
  }

  async update(user: User, data: Partial<UserAttributes>): Promise<User> {
    await user.update(data);
    return user;
  }

  async remove(user: User): Promise<void> {
    await user.destroy();
  }

  async count(): Promise<number> {
    return User.count();
  }
}

export default new UserRepository();
