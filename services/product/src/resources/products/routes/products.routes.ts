import { Router } from 'express';
import {
  getProductHandler,
  listProductsHandler,
  searchProductsHandler,
} from '../controllers/index.js';

export const productsRouter = Router();

productsRouter.get('/', listProductsHandler);
productsRouter.post('/search', searchProductsHandler);
productsRouter.get('/:slug', getProductHandler);
