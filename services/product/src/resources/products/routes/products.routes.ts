import { Router } from 'express';
import {
  getProductFiltersHandler,
  listProductsHandler,
} from '../controllers/index.js';

export const productsRouter = Router();

productsRouter.get('/', listProductsHandler);
productsRouter.get('/filters', getProductFiltersHandler);
