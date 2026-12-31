import { Router } from 'express';
import { verifyToken } from '../../../middleware/token-verifier.js';
import { getCartHandler } from '../controllers/cart.get.controller.js';
import { createCartItemHandler } from '../controllers/cart.items.create.controller.js';
import { deleteCartItemHandler } from '../controllers/cart.items.delete.controller.js';
import { updateCartItemHandler } from '../controllers/cart.items.update.controller.js';

export const cartRouter = Router();

cartRouter.use(verifyToken);

cartRouter.get('/', getCartHandler);
cartRouter.post('/items', createCartItemHandler);
cartRouter.patch('/items/:id', updateCartItemHandler);
cartRouter.delete('/items/:id', deleteCartItemHandler);
