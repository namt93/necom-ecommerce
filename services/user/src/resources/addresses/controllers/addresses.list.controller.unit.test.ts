import type { Request, Response } from 'express';
import { listAddresses } from '../services/addresses.service.js';
import { listAddressesHandler } from './addresses.list.controller.js';

jest.mock('../services/addresses.service.js', () => ({ listAddresses: jest.fn() }));

const SUB = 'auth0|abc';

const mockService = jest.mocked(listAddresses);
const response = { status: jest.fn(), json: jest.fn(), end: jest.fn() };

const run = (request: object) =>
  listAddressesHandler(
    { auth: { payload: { sub: SUB } }, ...request } as unknown as Request,
    response as unknown as Response
  );

beforeEach(() => {
  jest.resetAllMocks();
  response.status.mockReturnValue(response);
});

describe('listAddressesHandler', () => {
  it('lists the addresses of the token subject', async () => {
    const list = { total: 0, offset: 0, limit: 20, items: [] };
    mockService.mockResolvedValue(list);

    await run({ query: { userId: SUB } });

    expect(mockService).toHaveBeenCalledWith(SUB);
    expect(response.json).toHaveBeenCalledWith(list);
  });

  it('responds 404 and reads nothing for another user id', async () => {
    await run({ query: { userId: 'auth0|other' } });

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({ error: 'Address not found' });
    expect(mockService).not.toHaveBeenCalled();
  });

  it('responds 400 and calls nothing for invalid query parameters', async () => {
    await run({ query: {} });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Invalid query parameters',
      details: expect.arrayContaining([expect.objectContaining({ field: 'userId' })]),
    });
    expect(mockService).not.toHaveBeenCalled();
  });

  it('lets a service failure propagate', async () => {
    mockService.mockRejectedValue(new Error('db down'));

    await expect(run({ query: { userId: SUB } })).rejects.toThrow('db down');
    expect(response.json).not.toHaveBeenCalled();
  });

  it('rejects a request without a verified subject', async () => {
    await expect(run({ ...{ query: { userId: SUB } }, auth: undefined })).rejects.toThrow(
      'Unauthorized'
    );
    expect(mockService).not.toHaveBeenCalled();
  });
});
