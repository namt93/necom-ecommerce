import 'reflect-metadata';
import { Sequelize } from 'sequelize-typescript';
import { config } from './config.js';
import { CartItem } from './models/cart-item.model.js';
import { Cart } from './models/cart.model.js';

export const sequelize = new Sequelize({
  dialect: 'postgres',
  models: [Cart, CartItem],
  host: config.db.host,
  port: config.db.port,
  database: config.db.name,
  username: config.db.user,
  password: config.db.password,
  logging: false,
});

export async function connectDb(): Promise<void> {
  await sequelize.authenticate();
}
