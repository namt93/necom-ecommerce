import type { Response } from 'express';
import { sendAddressNotFound } from './not-found.js';

describe('sendAddressNotFound', () => {
  it('responds 404 with a generic body', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    sendAddressNotFound(res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Address not found' });
  });
});
