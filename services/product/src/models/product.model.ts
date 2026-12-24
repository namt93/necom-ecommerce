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
  declare id: string;

  @ForeignKey(() => Category)
  @Column(DataType.UUID)
  declare categoryId: string;

  @Column(DataType.STRING(255))
  declare name: string;

  @Column(DataType.STRING(255))
  declare slug: string;

  @AllowNull
  @Column(DataType.TEXT)
  declare description: string | null;

  @Column(DataType.BOOLEAN)
  declare isActive: boolean;

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date;

  @BelongsTo(() => Category)
  declare category: Category;

  @HasMany(() => ProductVariant)
  declare variants: ProductVariant[];

  @HasMany(() => ProductImage)
  declare images: ProductImage[];
}
