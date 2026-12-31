import { readFileSync } from 'node:fs';
import type { Express, json } from 'express';
import { load } from 'js-yaml';
import request from 'supertest';
import { z } from 'zod';

import { app } from './app.js';

const EXCLUDED_OPERATIONS = ['GET /api/health'];
const UNKNOWN_MOUNT = '/<unknown mount>';

const specSchema = z.object({
  servers: z.tuple([z.object({ url: z.string() })]),
  paths: z.record(z.string(), z.record(z.string(), z.unknown())),
});

const layerSchema = z.object({
  route: z
    .object({ path: z.string(), stack: z.array(z.object({ method: z.string() })) })
    .optional(),
  handle: z.unknown(),
  matchers: z.array(
    z.custom<(path: string) => false | { path: string }>((value) => typeof value === 'function')
  ),
});

const spec = specSchema.parse(
  load(readFileSync(require.resolve('@ecommerce/api-types/bundled.yml'), 'utf8'))
);

const specPaths = Object.entries(spec.paths).map(([path, item]) => ({
  path: `${spec.servers[0].url}${path}`,
  methods: Object.keys(item).filter((key) => key !== 'parameters'),
}));

const specOperations = specPaths.flatMap(({ path, methods }) =>
  methods.map((method) => `${method.toUpperCase()} ${path}`)
);

const mountCandidates = specPaths.flatMap(({ path }) =>
  path
    .split('/')
    .slice(1)
    .map((_, index, segments) => `/${segments.slice(0, index + 1).join('/')}`)
);

const nestedStack = (handle: unknown): unknown[] =>
  typeof handle === 'function' && 'stack' in handle && Array.isArray(handle.stack)
    ? handle.stack
    : [];

const findMountPath = (matchers: ((path: string) => false | { path: string })[]): string => {
  for (const candidate of mountCandidates) {
    for (const matcher of matchers) {
      const match = matcher(candidate);
      if (match) return match.path;
    }
  }
  return UNKNOWN_MOUNT;
};

const joinPaths = (prefix: string, path: string): string => (path === '/' ? prefix : prefix + path);

const collectOperations = (stack: unknown[], prefix: string): string[] =>
  stack.flatMap((item) => {
    const layer = layerSchema.parse(item);
    if (layer.route) {
      const { path, stack: handlers } = layer.route;
      return handlers.map(
        ({ method }) =>
          `${method.toUpperCase()} ${joinPaths(prefix, path).replace(/:(\w+)/g, '{$1}')}`
      );
    }
    const nested = nestedStack(layer.handle);
    return nested.length === 0
      ? []
      : collectOperations(nested, prefix + findMountPath(layer.matchers));
  });

const mountedOperations = collectOperations(app.router.stack, '').filter(
  (operation) => !EXCLUDED_OPERATIONS.includes(operation)
);

describe('app routes and the OpenAPI spec', () => {
  it('mounts at least one route', () => {
    expect(mountedOperations.length).toBeGreaterThan(0);
  });

  it('has an operation in the spec for every mounted route', () => {
    expect(specOperations).toEqual(expect.arrayContaining(mountedOperations));
  });
});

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
    expect(log).toHaveBeenCalledWith(
      'request failed',
      expect.objectContaining({ name: error instanceof Error ? error.name : typeof error })
    );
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
