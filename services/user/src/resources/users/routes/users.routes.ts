import { Router } from 'express';
import { verifyToken } from '../../../middleware/token-verifier.js';
import { getMeHandler } from '../controllers/users.me.controller.js';

export const usersRouter = Router();

usersRouter.get('/me', verifyToken, getMeHandler);
