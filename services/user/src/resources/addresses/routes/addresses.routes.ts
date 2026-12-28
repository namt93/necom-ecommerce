import express, { Router } from 'express';
import { verifyToken } from '../../../middleware/token-verifier.js';
import { createAddressHandler } from '../controllers/addresses.create.controller.js';
import { deleteAddressHandler } from '../controllers/addresses.delete.controller.js';
import { getAddressHandler } from '../controllers/addresses.get.controller.js';
import { listAddressesHandler } from '../controllers/addresses.list.controller.js';
import { updateAddressHandler } from '../controllers/addresses.update.controller.js';

const MAX_BODY_SIZE = '10kb';

export const addressesRouter = Router();

addressesRouter.use(verifyToken, express.json({ limit: MAX_BODY_SIZE }));

addressesRouter.get('/', listAddressesHandler);
addressesRouter.post('/', createAddressHandler);
addressesRouter.get('/:id', getAddressHandler);
addressesRouter.patch('/:id', updateAddressHandler);
addressesRouter.delete('/:id', deleteAddressHandler);
