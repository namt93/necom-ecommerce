import type { Request, Response } from 'express';
import { getCurrentUser, type CurrentUser } from '../services/users.service.js';
import { getMeHandler } from './users.me.controller.js';

jest.mock('../services/users.service.js', () => ({ getCurrentUser: jest.fn() }));

const mockGet = jest.mocked(getCurrentUser);
const response = { status: jest.fn(), json: jest.fn() };
const request = { auth: { payload: { sub: 'auth0|abc' }, token: 'token' } } as unknown as Request;

beforeEach(() => {
  jest.resetAllMocks();
  response.status.mockReturnValue(response);
});

describe('getMeHandler', () => {
  it('responds with the user of the token subject', async () => {
    const user = { id: 'a' } as CurrentUser;
    mockGet.mockResolvedValue(user);

    await getMeHandler(request, response as unknown as Response);

    expect(mockGet).toHaveBeenCalledWith('auth0|abc', 'token');
    expect(response.json).toHaveBeenCalledWith(user);
  });

  it('responds 502 when no user can be built', async () => {
    mockGet.mockResolvedValue(null);

    await getMeHandler(request, response as unknown as Response);

    expect(response.status).toHaveBeenCalledWith(502);
    expect(response.json).toHaveBeenCalledWith({ error: 'Bad gateway' });
  });

  it('lets a service failure propagate', async () => {
    mockGet.mockRejectedValue(new Error('db down'));

    await expect(getMeHandler(request, response as unknown as Response)).rejects.toThrow('db down');
    expect(response.json).not.toHaveBeenCalled();
  });
});
