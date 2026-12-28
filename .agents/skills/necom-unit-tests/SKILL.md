---
name: necom-unit-tests
description: Write and strengthen Jest unit tests for this repo, the `*.unit.test.ts` files in `services/product` and `services/user` and the `*.test.ts(x)` files in `web/`. Use when structuring `jest.mock` or `jest.mocked`, mocking a layer below the one under test (service, model, Auth0 SDK, axios through msw), mocking config or env values, asserting error and failure paths, covering boundaries and invalid input, adding missing failure-path coverage, or when a test passes but doesn't prove anything and needs strengthening. Covers what makes an assertion meaningful, test smells and what each lets through, and choosing realistic fixtures.
---

# Necom unit tests

- The example-based tier. It pins branches, error paths and boundaries, so a refactor can't quietly break a specific path.
- Code examples carry no comments except the ❌/✅ labels, like the rest of the repo.

## 1. Where these tests live

| Workspace | File | Run | Environment |
|---|---|---|---|
| `services/product` | `<name>.unit.test.ts`, next to the code | `npm run test:unit -w services/product` (no database) | Jest + ts-jest, `node` |
| `services/product` | `<name>.e2e.test.ts` in `models/` and `routes/` | `npm run test:e2e -w services/product` (needs PostgreSQL and `db:migrate`) | real database, throwaway schema |
| `services/user` | `<name>.unit.test.ts`, next to the code | `npm run test:unit -w services/user` (no database) | Jest + ts-jest, `node` |
| `services/user` | `<name>.e2e.test.ts` in `models/` and `routes/`, plus `src/db.e2e.test.ts` | `npm run test:e2e -w services/user` (needs PostgreSQL, not `db:migrate`) | real database, throwaway schema |
| `web` | `<name>.test.ts(x)`, next to the code | `npm run test -w web` | Jest + jsdom, React Testing Library, msw |

- `services/order` has no test runner. Don't write tests there, and don't reference one.
- User service e2e tests call `setupUserSchema()` (`src/test/database.ts`), which builds the schema from the baseline and migrations, and `startTestApp()` (`src/test/app.ts`), which starts a local fake Auth0 so the real token verification runs. Don't mock the token verifier in e2e tests.
- Never use the root `npm test`.
- Jest globals (`describe`, `it`, `expect`, `jest`) need no import. Web tests render through `@/test/test-utils`.
- Coverage fails below 90% (product and user) and 85% (web), and CI's missing-tests check fails when a changed source file has no test next to it with the right name (`<name>.test.ts(x)`, `<name>.unit.test.ts`, or `<name>.<word>.e2e.test.ts`). Rules are in AGENTS.md under "CI".

Which layer gets which kind of test in the product and user services:

| Layer | Test | What is mocked |
|---|---|---|
| `schemas/` | unit, call `safeParse` directly | nothing |
| `controllers/` | unit, hand-made `req` and `res` | the service module |
| `services/` | unit | the model module (`../models/*.js`) |
| `models/` | e2e, real PostgreSQL | nothing |
| `routes/` | e2e, supertest | nothing |
| `clients/` | unit | `fetch` (`jest.spyOn(global, 'fetch')`) and the config module |
| `middleware/` | unit | the config module |
| `app.ts` | unit, supertest | the controller modules (and the token verifier in the user service) |

Never mock Sequelize in a unit test. Only `models/` imports the table classes, so that layer is tested against the real database, and the layers above it mock the model module instead.

## 2. The one question worth asking

**Could I break the logic and still pass?**

If yes, the test is decorative. Everything below is a way of answering "no".

## 3. Assert outcomes, not execution

`expect(fn).toHaveBeenCalled()` proves the line ran. It doesn't prove the line was right: swap the arguments, invert a boolean, drop a field, and it still passes.

```ts
// ❌
expect(mockListProducts).toHaveBeenCalled();

// ✅
expect(mockListProducts).toHaveBeenCalledWith({
  limit: 5,
  offset: 0,
  search: 'áo',
  orderBy: 'createdAt',
  sort: 'desc',
});
```

Assert the value that matters: the payload passed on, the status sent, the error thrown, the text on screen. When a function's whole job is to shape data, assert the whole shape. Also assert what must not happen (`expect(mockListProducts).not.toHaveBeenCalled()` after a 400).

## 4. Exercise the failure path of everything you mock

A mocked dependency whose failure path is untested is a mock, not a test. If you stubbed the model, the Auth0 SDK or an HTTP call, add the case where it rejects and assert what the caller does: propagates, retries, maps to another error, or shows an error state.

```ts
it('lets a service failure propagate instead of responding', async () => {
  mockListProducts.mockRejectedValue(new Error('db down'));

  await expect(run({})).rejects.toThrow('db down');
  expect(mockResponse.json).not.toHaveBeenCalled();
});
```

- Express 5 forwards a rejected async handler to the error middleware, so a controller test asserts the rejection. It doesn't expect a `try/catch` or a `next(err)`.
- Cover every error the code distinguishes. If it branches on a 400 versus a 500, or on a 401 versus a network error, each branch needs a test, or the branch is untested code that looks covered.

## 5. Cover boundaries and invalid input

Happy-path-only tests pass right up until a user does something ordinary. Include:

- The empty case: empty array, empty string, `0`, a product with no variants or no images.
- `null` and `undefined` for anything optional (`salePrice: null` is different from a missing `salePrice`).
- The boundary either side of a limit, not the middle: `limit` of 0, 1, 100 and 101; a search at the maximum length and one character over.
- Input the code must reject, asserting that it rejects, including unknown fields and unknown query parameters.
- Stock at 0 and 1, and prices as whole VND numbers.

## 6. One behaviour per test

Two unrelated assertions in one `it` hides which one regressed and makes the failure message useless. Split them. Several `expect`s on the same outcome are fine (a status and its body).

## 7. Naming

The test name states the behaviour, so a failure reads as a sentence about the system:

- ✅ `responds 400 with the field details for an invalid query`
- ✅ `keeps the order of the rows`
- ✅ `lets a service failure propagate instead of responding`
- ❌ `test list`
- ❌ `calls the service`
- ❌ `works correctly`

If the name doesn't say what rule or failure mode is at stake, the next person to touch it will delete it, because nobody can tell what it was protecting. Group with one top-level `describe` named after the unit, and nested `describe`s for each function or feature.

## 8. Test smells

Each of these maps to a class of production failure:

| Smell | What it lets through |
|---|---|
| Happy path only | User error failures |
| Over-mocking | Integration outages |
| Weak assertions | Silent logic break |
| Multiple behaviours in one test | Hidden regressions |
| Tiny or synthetic test data | Scale and localization failures |
| No error tests | UX defects |
| No boundaries | Edge outages |
| Asserting a component's internals (state, class names) | Refactors that break nothing a user sees |

## 9. Mocking

### Modules

`jest.mock` at module scope with a factory, then `jest.mocked` for typed access. In the product and user services, source files import with a `.js` suffix, and the mock path uses the same suffix (Jest's `moduleNameMapper` strips it).

```ts
import { findActiveProducts } from '../models/products.list.model.js';
import { listProducts } from './products.service.js';

jest.mock('../models/products.list.model.js', () => ({
  findActiveProducts: jest.fn(),
  findKnownOptionValueIds: jest.fn(),
}));

const mockFindActiveProducts = jest.mocked(findActiveProducts);
```

`jest.mocked` keeps the real signature, so a change to the source breaks the test at type-check instead of at runtime. Prefer it over hand-written `as jest.Mock` casts: a cast lets a test keep passing against a function that no longer exists in that shape.

- Mock the module the code under test imports, not a module further down.
- Set default return values in `beforeEach` (`mockFindActiveProducts.mockResolvedValue({ total: 0, rows: [] })`), so each test overrides only what it is about.
- Return values carry over between tests in both workspaces. The product and user configs set `clearMocks` and `restoreMocks`, but in Jest 30 `clearMocks` only clears call history and `restoreMocks` only undoes `jest.spyOn`, so a `mockReturnValue` or an unused `mockReturnValueOnce` leaks into the next test. The web config resets nothing. In all of them, give every mock a default in `beforeEach`, or call `jest.resetAllMocks()` first, so a test never depends on what an earlier one left behind.

### Express request and response

Build a minimal `req` and `res` by hand and cast once, in a helper. Don't pull in supertest for a controller unit test: that is what the `routes/` e2e tests are for.

```ts
const run = (query: unknown) =>
  listProductsHandler({ query } as unknown as Request, mockResponse as unknown as Response);

mockResponse = { status: jest.fn().mockReturnThis(), json: jest.fn() };
```

### Web: hooks, data and the SDK

- Component tests mock your own hooks (`jest.mock('@/services/api/products')`), never TanStack Query. Return only the fields the component reads (`isPending`, `isError`, `data`, `refetch`), cast once in a `mockQuery` helper.
- Test each data state: loading, error (with its retry), empty, and success.
- Data hooks in `services/api/` and `services/request.ts` are tested with the real TanStack Query and axios, and an msw handler (`server.use(rest.get(...))` from `@/test/server`). `onUnhandledRequest: 'error'` only logs a console error and makes the request fail with a network error. The test goes red only if that error reaches it, so code that catches the error (an error state, a retry) still passes: register a handler for every request the test triggers, and assert the outcome. A test that mocks the hook can't prove retries, caching or the bearer header.
- Mock a third-party SDK at its package (`jest.mock('@auth0/auth0-react')`) and type the stub with `ReturnType<typeof useAuth0>`.
- Query by role and accessible name, with the strings from `COPY`, the way a user would. Use `userEvent`, not `fireEvent`.

### Time

Use `jest.useFakeTimers()` for debounces and timeouts, and restore real timers in `afterEach`. Never depend on the real clock or today's date.

### Config and environment values

- Prefer mocking the module that reads them (`jest.mock('../config.js', () => ({ config: { ... } }))`).
- When the code must read the variable (`web/src/config.test.ts`), save the original `process.env` values, set what the test needs, `jest.resetModules()` and `await import(...)` the module, and restore every touched variable in `afterEach`. A mutation that leaks into another test file is a flaky suite.
- Never put a real key or secret in a test. Use obvious placeholders (`tenant.example.auth0.com`).

### Don't over-mock

Mock what crosses a process boundary: database, HTTP, clock, filesystem, a third-party SDK. Don't mock the unit's own collaborators when calling them for real is cheap and deterministic (zod schemas, pure helpers like `formatPrice`). A test that mocks everything asserts only that you configured your own mocks correctly, and it stays green through a refactor that breaks the real integration.

## 10. Fixtures

Build fixtures with the types the code receives at runtime, not the declared TypeScript types. For example, `pg` returns `bigint` and `numeric` columns as strings and timestamps as `Date`, whatever the model class claims. A test with a convenient fixture type passes while production breaks.

Make the data resemble production:

- Response types come from `@ecommerce/api-types`, so a fixture that drifts from the spec fails type-check.
- Vietnamese names with diacritics (`Áo thun nam`), slugs like `ao-thun-nam`, whole-VND prices (`100000`), real-shaped UUIDs, `auth0|abc` for a `sub`.
- Status and option values taken from the real enum or schema, not `'foo'`.
- At least one case where optional fields are absent or `null`.
- A factory with overrides (`makeRow({ id: 'b' })`) beats copy-pasted literals, and keeps each test about the one field it changes.

## 11. Strengthening an existing test

When a test passes but you don't trust it, in rough order of value:

1. Turn a `toHaveBeenCalled()` into `toHaveBeenCalledWith(...)` asserting the real payload.
2. Add the case where a mocked dependency rejects.
3. Add a boundary and an invalid-input case.
4. Split an `it` that asserts two unrelated things.
5. Replace synthetic fixtures with production-shaped ones.
6. Rename it to state the behaviour it protects.
7. Check it would fail: revert or break the line it covers and confirm the test goes red.

Keep existing passing tests intact while doing this. Deleting a weak test loses whatever it did cover. Only add or update tests for the code you changed. If you find weak tests elsewhere, report them, don't rewrite them unasked.

## 12. Checklist

- [ ] File name matches the tier: `<name>.unit.test.ts` (product) or `<name>.test.ts(x)` (web), next to the code.
- [ ] Test names state the behaviour and the rule at stake.
- [ ] One behaviour per test.
- [ ] Assertions check outcomes: the logic could not break and still pass.
- [ ] Every mocked dependency has its failure path exercised.
- [ ] Every branch the code distinguishes has a test.
- [ ] Boundaries, empty cases, `null` and `undefined`, and rejected input are covered.
- [ ] `jest.mocked` for typed mocks. Models are never mocked with Sequelize. Config is mocked, or `process.env` is restored in `afterEach`.
- [ ] Nothing mocked that could cheaply be called for real.
- [ ] Web: queries by role and name with `COPY` strings, no TanStack Query mock, no dependence on the clock.
- [ ] Fixtures use runtime types, production-shaped values and the spec's types.
- [ ] `npm run test:unit -w services/product`, `npm run test:unit -w services/user` or `npm run test -w web` passes, and `npm run type-check`, `npm run lint` and `npm run format:check` are clean.

## 13. Related skills

- `react-vite-patterns`: component, hook and msw test setup in `web/`.
- `postgres-sequelize-optimization`: the query code the e2e tests exercise.
- `necom-code-review`: its test items check whether each new test would fail with the fix removed, and whether a mocked layer can prove what the test claims.
