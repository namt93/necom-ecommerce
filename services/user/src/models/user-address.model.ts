import {
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';

@Table({ tableName: 'user_addresses', underscored: true })
export class UserAddress extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column(DataType.STRING(255))
  declare userId: string;

  @Column(DataType.STRING(255))
  declare recipientName: string;

  @Column(DataType.STRING(20))
  declare phone: string;

  @Column(DataType.STRING(255))
  declare addressLine: string;

  @Column(DataType.STRING(100))
  declare ward: string;

  @Column(DataType.STRING(100))
  declare province: string;

  @Column(DataType.BOOLEAN)
  declare isDefault: boolean;

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date;
}
