import type { Express, json } from 'express';
import request from 'supertest';

import { app } from './app.js';

const appWithParser = (parser: ReturnType<typeof json>): Express => {
  jest.resetModules();
  const express = jest.requireActual<typeof import('express')>('express');
  jest.spyOn(express, 'json').mockReturnValue(parser);
  return jest.requireActual<typeof import('./app.js')>('./app.js').app;
};

describe('GET /api/health', () => {
  it('reports the order service as up', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'order' });
  });
});

describe('error handling', () => {
  it.each([
    ['malformed JSON', 'application/json', '{"a":', 400, 'Invalid request body'],
    [
      'a body over the size limit',
      'application/json',
      JSON.stringify({ a: 'x'.repeat(11_000) }),
      413,
      'Request body too large',
    ],
    [
      'an unsupported charset',
      'application/json; charset=latin9',
      '{}',
      415,
      'Unsupported media type',
    ],
  ])('answers %s with a generic body', async (_label, contentType, body, status, message) => {
    const res = await request(app).post('/api/health').set('Content-Type', contentType).send(body);

    expect(res.status).toBe(status);
    expect(res.body).toEqual({ error: message });
  });

  it.each([
    ['an Error', new Error('database password is hunter2')],
    ['a string', 'boom'],
    ['a client error that is not exposed', Object.assign(new Error('secret'), { status: 400 })],
  ])('hides %s behind a 500', async (_label, error) => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    const failing = appWithParser((_req, _res, next) => next(error));

    const res = await request(failing).get('/api/health');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(log).toHaveBeenCalledWith(error);
  });

  it('drops the connection when the response has already started', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const failing = appWithParser((_req, res, next) => {
      res.write('partial');
      next(new Error('boom'));
    });

    await expect(request(failing).get('/api/health')).rejects.toThrow();
  });
});
