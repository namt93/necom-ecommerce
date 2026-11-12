import {
  AllowNull,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { Category } from './category.model.js';
import { ProductImage } from './product-image.model.js';
import { ProductVariant } from './product-variant.model.js';

@Table({ tableName: 'products', underscored: true })
export class Product extends Model {
  @PrimaryKey
  @Column(DataType.UUID)
  id!: string;

  @ForeignKey(() => Category)
  @Column(DataType.UUID)
  categoryId!: string;

  @Column(DataType.STRING(255))
  name!: string;

  @AllowNull
  @Column(DataType.TEXT)
  description!: string | null;

  @Column(DataType.BOOLEAN)
  isActive!: boolean;

  @CreatedAt
  @Column(DataType.DATE)
  createdAt!: Date;

  @BelongsTo(() => Category)
  category!: Category;

  @HasMany(() => ProductVariant)
  variants!: ProductVariant[];

  @HasMany(() => ProductImage)
  images!: ProductImage[];
}
