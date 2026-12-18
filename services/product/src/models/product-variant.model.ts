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

@Table({ tableName: 'product_variants', underscored: true })
export class ProductVariant extends Model {
  @PrimaryKey
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => Product)
  @Column(DataType.UUID)
  declare productId: string;

  @Column(DataType.STRING(64))
  declare sku: string;

  @Column(DataType.STRING(255))
  declare name: string;

  @Column(DataType.INTEGER)
  declare price: number;

  @AllowNull
  @Column(DataType.INTEGER)
  declare salePrice: number | null;

  @Column(DataType.INTEGER)
  declare stock: number;

  @BelongsTo(() => Product)
  declare product: Product;
}
