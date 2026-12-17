import {
  AllowNull,
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';

@Table({ tableName: 'users', underscored: true })
export class User extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id!: string;

  @Column(DataType.STRING(255))
  authId!: string;

  @Column(DataType.STRING(20))
  role!: 'customer' | 'admin';

  @Column(DataType.STRING(255))
  email!: string;

  @AllowNull
  @Column(DataType.STRING(255))
  displayName!: string | null;

  @AllowNull
  @Column(DataType.TEXT)
  avatarUrl!: string | null;

  @CreatedAt
  @Column(DataType.DATE)
  createdAt!: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updatedAt!: Date;
}
