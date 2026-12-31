import type { Response } from 'express';
import { z } from 'zod';
import { sendInvalidInput } from './invalid-input.js';

describe('sendInvalidInput', () => {
  it('lists each bad field and unknown parameter', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const { error } = z.strictObject({ a: z.string() }).safeParse({ a: 1, b: 2 });

    sendInvalidInput(res as Partial<Response> as Response, error as z.ZodError, 'Bad');

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Bad',
      details: [
        { field: 'a', message: expect.any(String) },
        { field: 'b', message: 'Unknown parameter' },
      ],
    });
  });
});
