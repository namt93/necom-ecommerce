import express, { Router } from 'express';
import { verifyToken } from '../../../middleware/token-verifier.js';
import {
  createAddressHandler,
  deleteAddressHandler,
  getAddressHandler,
  listAddressesHandler,
  updateAddressHandler,
} from '../controllers/index.js';

const MAX_BODY_SIZE = '10kb';

export const addressesRouter = Router();

addressesRouter.use(verifyToken, express.json({ limit: MAX_BODY_SIZE }));

addressesRouter.get('/', listAddressesHandler);
addressesRouter.post('/', createAddressHandler);
addressesRouter.get('/:id', getAddressHandler);
addressesRouter.patch('/:id', updateAddressHandler);
addressesRouter.delete('/:id', deleteAddressHandler);
