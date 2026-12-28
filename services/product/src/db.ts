import 'reflect-metadata';
import { Sequelize } from 'sequelize-typescript';
import { config } from './config.js';
import { Category } from './models/category.model.js';
import { Product } from './models/product.model.js';
import { ProductVariant } from './models/product-variant.model.js';
import { ProductImage } from './models/product-image.model.js';

export const sequelize = new Sequelize({
  dialect: 'postgres',
  models: [Category, Product, ProductVariant, ProductImage],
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
