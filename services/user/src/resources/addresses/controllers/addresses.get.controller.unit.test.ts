import type { Request, Response } from 'express';
import { getAddress } from '../services/addresses.service.js';
import { getAddressHandler } from './addresses.get.controller.js';

jest.mock('../services/addresses.service.js', () => ({ getAddress: jest.fn() }));

const SUB = 'auth0|abc';
const ID = '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40';
const INPUT = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
};

const mockService = jest.mocked(getAddress);
const response = { status: jest.fn(), json: jest.fn(), end: jest.fn() };

const run = (request: object) =>
  getAddressHandler(
    { auth: { payload: { sub: SUB } }, ...request } as unknown as Request,
    response as unknown as Response
  );

beforeEach(() => {
  jest.resetAllMocks();
  response.status.mockReturnValue(response);
});

describe('getAddressHandler', () => {
  it('responds with the address of the token subject', async () => {
    const address = { id: ID, ...INPUT, isDefault: true };
    mockService.mockResolvedValue(address);

    await run({ params: { id: ID } });

    expect(mockService).toHaveBeenCalledWith(SUB, ID);
    expect(response.json).toHaveBeenCalledWith(address);
  });

  it('responds 404 for an address the user does not have', async () => {
    mockService.mockResolvedValue(null);

    await run({ params: { id: ID } });

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({ error: 'Address not found' });
  });

  it('responds 400 and calls nothing for invalid path parameters', async () => {
    await run({ params: { id: '42' } });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Invalid path parameters' })
    );
    expect(mockService).not.toHaveBeenCalled();
  });

  it('lets a service failure propagate', async () => {
    mockService.mockRejectedValue(new Error('db down'));

    await expect(run({ params: { id: ID } })).rejects.toThrow('db down');
    expect(response.json).not.toHaveBeenCalled();
  });

  it('rejects a request without a verified subject', async () => {
    await expect(run({ ...{ params: { id: ID } }, auth: undefined })).rejects.toThrow(
      'Unauthorized'
    );
    expect(mockService).not.toHaveBeenCalled();
  });
});
