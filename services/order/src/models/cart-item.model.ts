import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { Cart } from './cart.model.js';

@Table({ tableName: 'cart_items', underscored: true })
export class CartItem extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => Cart)
  @Column(DataType.UUID)
  declare cartId: string;

  @Column(DataType.UUID)
  declare productVariantId: string;

  @Column(DataType.INTEGER)
  declare quantity: number;

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date;

  @BelongsTo(() => Cart)
  declare cart: Cart;
}
