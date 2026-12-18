import { Column, DataType, HasMany, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { Product } from './product.model.js';

@Table({ tableName: 'categories', underscored: true })
export class Category extends Model {
  @PrimaryKey
  @Column(DataType.UUID)
  declare id: string;

  @Column(DataType.STRING(255))
  declare name: string;

  @Column(DataType.STRING(255))
  declare slug: string;

  @HasMany(() => Product)
  declare products: Product[];
}
