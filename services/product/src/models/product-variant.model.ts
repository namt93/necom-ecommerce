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
  id!: string;

  @ForeignKey(() => Product)
  @Column(DataType.UUID)
  productId!: string;

  @Column(DataType.STRING(64))
  sku!: string;

  @Column(DataType.STRING(255))
  name!: string;

  @Column(DataType.INTEGER)
  price!: number;

  @AllowNull
  @Column(DataType.INTEGER)
  salePrice!: number | null;

  @Column(DataType.INTEGER)
  stock!: number;

  @BelongsTo(() => Product)
  product!: Product;
}
