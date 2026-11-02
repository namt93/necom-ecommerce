import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { Product } from './product.model.js';

@Table({ tableName: 'product_images', underscored: true, updatedAt: false })
export class ProductImage extends Model {
  @PrimaryKey
  @Column(DataType.UUID)
  id!: string;

  @ForeignKey(() => Product)
  @Column(DataType.UUID)
  productId!: string;

  @Column(DataType.TEXT)
  path!: string;

  @Column(DataType.INTEGER)
  position!: number;

  @BelongsTo(() => Product)
  product!: Product;
}
