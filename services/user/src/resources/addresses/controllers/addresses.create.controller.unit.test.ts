import type { Request, Response } from 'express';
import { addAddress } from '../services/addresses.service.js';
import { createAddressHandler } from './addresses.create.controller.js';

jest.mock('../services/addresses.service.js', () => ({ addAddress: jest.fn() }));

const SUB = 'auth0|abc';
const ID = '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40';
const INPUT = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
};

const mockService = jest.mocked(addAddress);
const response = { status: jest.fn(), json: jest.fn(), end: jest.fn() };

const run = (request: object) =>
  createAddressHandler(
    { auth: { payload: { sub: SUB } }, ...request } as unknown as Request,
    response as unknown as Response
  );

beforeEach(() => {
  jest.resetAllMocks();
  response.status.mockReturnValue(response);
});

describe('createAddressHandler', () => {
  it('responds 201 with the new address', async () => {
    const address = { id: ID, ...INPUT, isDefault: true };
    mockService.mockResolvedValue(address);

    await run({ body: INPUT });

    expect(mockService).toHaveBeenCalledWith(SUB, INPUT);
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json).toHaveBeenCalledWith(address);
  });

  it('responds 409 at the limit', async () => {
    mockService.mockResolvedValue(null);

    await run({ body: INPUT });

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith({ error: 'Address limit reached' });
  });

  it('responds 400 and calls nothing for an invalid request body', async () => {
    await run({ body: {} });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Invalid request body',
      details: expect.arrayContaining([expect.objectContaining({ field: 'recipientName' })]),
    });
    expect(mockService).not.toHaveBeenCalled();
  });

  it('lets a service failure propagate', async () => {
    mockService.mockRejectedValue(new Error('db down'));

    await expect(run({ body: INPUT })).rejects.toThrow('db down');
    expect(response.json).not.toHaveBeenCalled();
  });

  it('rejects a request without a verified subject', async () => {
    await expect(run({ ...{ body: INPUT }, auth: undefined })).rejects.toThrow('Unauthorized');
    expect(mockService).not.toHaveBeenCalled();
  });
});
