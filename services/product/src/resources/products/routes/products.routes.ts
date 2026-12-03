import { Router } from 'express';
import {
  listProductsHandler,
  searchProductsHandler,
} from '../controllers/index.js';

export const productsRouter = Router();

productsRouter.get('/', listProductsHandler);
productsRouter.post('/search', searchProductsHandler);
