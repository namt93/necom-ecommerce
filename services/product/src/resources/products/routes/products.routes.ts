import { Router } from 'express';
import { getProductHandler } from '../controllers/products.get.controller.js';
import { listProductsHandler } from '../controllers/products.list.controller.js';
import { lookupVariantsHandler } from '../controllers/products.lookup-variants.controller.js';
import { searchProductsHandler } from '../controllers/products.search.controller.js';

export const productsRouter = Router();

productsRouter.get('/', listProductsHandler);
productsRouter.post('/search', searchProductsHandler);
productsRouter.post('/variants/lookup', lookupVariantsHandler);
productsRouter.get('/:slug', getProductHandler);
