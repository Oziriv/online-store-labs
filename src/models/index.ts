import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/db';

// ============ USER ============
export interface UserAttributes {
  id: number;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  avatar: string;
  activationLink: string | null;
  activated: boolean;
  resetToken: string | null;
  role: string;
}

export type UserCreationAttributes = Optional<
  UserAttributes,
  'id' | 'avatar' | 'activationLink' | 'activated' | 'resetToken' | 'role'
>;

export class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes
{
  declare id: number;
  declare email: string;
  declare password: string;
  declare first_name: string;
  declare last_name: string;
  declare avatar: string;
  declare activationLink: string | null;
  declare activated: boolean;
  declare resetToken: string | null;
  declare role: string;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      unique: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    password: { type: DataTypes.STRING(255), allowNull: false },
    first_name: { type: DataTypes.STRING(100), allowNull: false },
    last_name: { type: DataTypes.STRING(100), allowNull: false },
    avatar: {
      type: DataTypes.STRING(500),
      allowNull: false,
      defaultValue: '/uploads/default-avatar.svg',
    },
    activationLink: { type: DataTypes.STRING(255), allowNull: true, unique: true },
    activated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    resetToken: { type: DataTypes.STRING(255), allowNull: true },
    role: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'USER',
      validate: { isIn: [['USER', 'ADMIN']] },
    },
  },
  {
    sequelize,
    modelName: 'user',
    tableName: 'users',
    timestamps: false,
  },
);

// ============ CATEGORY ============
export interface CategoryAttributes {
  id: number;
  name: string;
  description: string;
}

export type CategoryCreationAttributes = Optional<CategoryAttributes, 'id'>;

export class Category
  extends Model<CategoryAttributes, CategoryCreationAttributes>
  implements CategoryAttributes
{
  declare id: number;
  declare name: string;
  declare description: string;
}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      unique: true,
    },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
  },
  {
    sequelize,
    modelName: 'category',
    tableName: 'categories',
    timestamps: false,
  },
);

// ============ PRODUCT ============
export interface ProductAttributes {
  id: number;
  name: string;
  image: string;
  description: string;
  price: number;
  category_id: number | null;
  stock_quantity: number;
}

export type ProductCreationAttributes = Optional<
  ProductAttributes,
  'id' | 'image' | 'category_id' | 'stock_quantity'
>;

export class Product
  extends Model<ProductAttributes, ProductCreationAttributes>
  implements ProductAttributes
{
  declare id: number;
  declare name: string;
  declare image: string;
  declare description: string;
  declare price: number;
  declare category_id: number | null;
  declare stock_quantity: number;
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      unique: true,
    },
    name: { type: DataTypes.STRING(200), allowNull: false },
    image: {
      type: DataTypes.STRING(500),
      allowNull: false,
      defaultValue: '/uploads/default-product.svg',
    },
    description: { type: DataTypes.TEXT, allowNull: false },
    price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    category_id: { type: DataTypes.INTEGER, allowNull: true },
    stock_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
  },
  {
    sequelize,
    modelName: 'product',
    tableName: 'products',
    timestamps: false,
  },
);

// ============ REVIEW ============
export interface ReviewAttributes {
  id: number;
  product_id: number;
  user_id: number;
  text: string;
}

export type ReviewCreationAttributes = Optional<ReviewAttributes, 'id'>;

export class Review
  extends Model<ReviewAttributes, ReviewCreationAttributes>
  implements ReviewAttributes
{
  declare id: number;
  declare product_id: number;
  declare user_id: number;
  declare text: string;
}

Review.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      unique: true,
    },
    product_id: { type: DataTypes.INTEGER, allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    text: { type: DataTypes.TEXT, allowNull: false },
  },
  {
    sequelize,
    modelName: 'review',
    tableName: 'reviews',
    timestamps: false,
  },
);

// ============ ORDER ============
export interface OrderAttributes {
  id: number;
  user_id: number;
  date: Date;
  amount: number;
  status: string;
}

export type OrderCreationAttributes = Optional<OrderAttributes, 'id' | 'date' | 'amount' | 'status'>;

export class Order
  extends Model<OrderAttributes, OrderCreationAttributes>
  implements OrderAttributes
{
  declare id: number;
  declare user_id: number;
  declare date: Date;
  declare amount: number;
  declare status: string;
}

Order.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      unique: true,
    },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    status: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'pending',
      validate: {
        isIn: [['pending', 'paid', 'shipped', 'delivered', 'cancelled']],
      },
    },
  },
  {
    sequelize,
    modelName: 'order',
    tableName: 'orders',
    timestamps: false,
  },
);

// ============ ORDER ITEM ============
export interface OrderItemAttributes {
  id: number;
  order_id: number;
  product_id: number;
  price_at_a_time: number;
  quantity: number;
}

export type OrderItemCreationAttributes = Optional<OrderItemAttributes, 'id' | 'quantity'>;

export class OrderItem
  extends Model<OrderItemAttributes, OrderItemCreationAttributes>
  implements OrderItemAttributes
{
  declare id: number;
  declare order_id: number;
  declare product_id: number;
  declare price_at_a_time: number;
  declare quantity: number;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      unique: true,
    },
    order_id: { type: DataTypes.INTEGER, allowNull: false },
    product_id: { type: DataTypes.INTEGER, allowNull: false },
    price_at_a_time: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: { min: 0 },
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: { min: 1 },
    },
  },
  {
    sequelize,
    modelName: 'order_item',
    tableName: 'order_items',
    timestamps: false,
  },
);

// ============ ASSOCIATIONS ============
User.hasMany(Review, { foreignKey: 'user_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Review.belongsTo(User, { foreignKey: 'user_id' });

Product.hasMany(Review, { foreignKey: 'product_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Review.belongsTo(Product, { foreignKey: 'product_id' });

User.hasMany(Order, { foreignKey: 'user_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Order.belongsTo(User, { foreignKey: 'user_id' });

Category.hasMany(Product, { foreignKey: 'category_id', onDelete: 'SET NULL', onUpdate: 'CASCADE' });
Product.belongsTo(Category, { foreignKey: 'category_id' });

Order.hasMany(OrderItem, { foreignKey: 'order_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id' });

Product.hasMany(OrderItem, { foreignKey: 'product_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id' });

export const models = { User, Category, Product, Review, Order, OrderItem };
