import 'reflect-metadata';
import { Category } from './category.model.js';
import { ProductImage } from './product-image.model.js';
import { ProductVariant } from './product-variant.model.js';
import { Product } from './product.model.js';

export { Category, Product, ProductImage, ProductVariant };

export const models = [Category, Product, ProductVariant, ProductImage];
