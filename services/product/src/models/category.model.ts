import {
  Column,
  DataType,
  HasMany,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { Product } from './product.model.js';

@Table({ tableName: 'categories', underscored: true })
export class Category extends Model {
  @PrimaryKey
  @Column(DataType.UUID)
  id!: string;

  @Column(DataType.STRING(255))
  name!: string;

  @Column(DataType.STRING(255))
  slug!: string;

  @HasMany(() => Product)
  products!: Product[];
}
