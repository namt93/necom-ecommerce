import type { Response } from 'express';
import { z } from 'zod';
import { sendInvalidInput } from './invalid-input.js';

describe('sendInvalidInput', () => {
  it('lists each invalid field and each unknown one', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const { error } = z.strictObject({ name: z.string() }).safeParse({ name: 1, extra: 2 });

    sendInvalidInput(res as unknown as Response, error as z.ZodError, 'Invalid request body');

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Invalid request body',
      details: [
        { field: 'name', message: expect.any(String) },
        { field: 'extra', message: 'Unknown parameter' },
      ],
    });
  });
});
