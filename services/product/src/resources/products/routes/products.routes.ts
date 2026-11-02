import { Router } from 'express';
import { listProductsHandler } from '../controllers/index.js';

export const productsRouter = Router();

productsRouter.get('/', listProductsHandler);
