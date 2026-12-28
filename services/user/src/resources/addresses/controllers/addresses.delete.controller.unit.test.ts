import type { Request, Response } from 'express';
import { removeAddress } from '../services/addresses.service.js';
import { deleteAddressHandler } from './addresses.delete.controller.js';

jest.mock('../services/addresses.service.js', () => ({ removeAddress: jest.fn() }));

const SUB = 'auth0|abc';
const ID = '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40';

const mockService = jest.mocked(removeAddress);
const response = { status: jest.fn(), json: jest.fn(), end: jest.fn() };

const run = (request: object) =>
  deleteAddressHandler(
    { auth: { payload: { sub: SUB } }, ...request } as unknown as Request,
    response as unknown as Response
  );

beforeEach(() => {
  jest.resetAllMocks();
  response.status.mockReturnValue(response);
});

describe('deleteAddressHandler', () => {
  it('responds 204 with no body', async () => {
    mockService.mockResolvedValue(true);

    await run({ params: { id: ID } });

    expect(mockService).toHaveBeenCalledWith(SUB, ID);
    expect(response.status).toHaveBeenCalledWith(204);
    expect(response.end).toHaveBeenCalledWith();
  });

  it('responds 404 for an address the user does not have', async () => {
    mockService.mockResolvedValue(false);

    await run({ params: { id: ID } });

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({ error: 'Address not found' });
  });

  it('responds 400 and calls nothing for invalid path parameters', async () => {
    await run({ params: { id: '42' } });

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Invalid path parameters',
      details: expect.arrayContaining([expect.objectContaining({ field: 'id' })]),
    });
    expect(mockService).not.toHaveBeenCalled();
  });

  it('lets a service failure propagate', async () => {
    mockService.mockRejectedValue(new Error('db down'));

    await expect(run({ params: { id: ID } })).rejects.toThrow('db down');
    expect(response.status).not.toHaveBeenCalled();
    expect(response.end).not.toHaveBeenCalled();
  });

  it('rejects a request without a verified subject', async () => {
    await expect(run({ ...{ params: { id: ID } }, auth: undefined })).rejects.toThrow(
      'Unauthorized'
    );
    expect(mockService).not.toHaveBeenCalled();
  });
});
