import {
  AllowNull,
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
  declare id: string;

  @ForeignKey(() => Product)
  @Column(DataType.UUID)
  declare productId: string;

  @Column(DataType.TEXT)
  declare path: string;

  @Column(DataType.INTEGER)
  declare position: number;

  @AllowNull
  @Column(DataType.INTEGER)
  declare optionValueId: number | null;

  @BelongsTo(() => Product)
  declare product: Product;
}
