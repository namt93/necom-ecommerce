import 'reflect-metadata';
import { User } from './user.model.js';
import { UserAddress } from './user-address.model.js';

export { User, UserAddress };

export const models = [User, UserAddress];
