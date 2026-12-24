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
  declare id: string;

  @Column(DataType.STRING(255))
  declare authId: string;

  @Column(DataType.STRING(20))
  declare role: 'customer' | 'admin';

  @Column(DataType.STRING(255))
  declare email: string;

  @AllowNull
  @Column(DataType.STRING(255))
  declare displayName: string | null;

  @AllowNull
  @Column(DataType.TEXT)
  declare avatarUrl: string | null;

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date;
}
