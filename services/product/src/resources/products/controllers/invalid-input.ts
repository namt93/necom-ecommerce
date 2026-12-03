import type { Response } from 'express';
import type { z } from 'zod';

export function sendInvalidInput(
  res: Response,
  error: z.ZodError,
  message: string,
): void {
  const details = error.issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys'
      ? issue.keys.map((key) => ({ field: key, message: 'Unknown parameter' }))
      : [{ field: issue.path.join('.'), message: issue.message }],
  );
  res.status(400).json({ error: message, details });
}
