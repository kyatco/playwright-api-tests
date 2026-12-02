import { expect } from '@playwright/test';
import type { ZodType } from 'zod';
import { users } from '../data/users';
import {
  CartSchema,
  ErrorSchema,
  LoginResponseSchema,
  PaginatedProductsSchema,
  ProductSchema,
  UserSchema,
} from '../src/schemas';
import { Given, When, Then, type ScenarioContext } from './fixtures';

// Schema names usable in feature files: And the response should match the "<name>" schema
const schemas: Record<string, ZodType> = {
  'paginated products': PaginatedProductsSchema,
  product: ProductSchema,
  user: UserSchema,
  'login response': LoginResponseSchema,
  cart: CartSchema,
  error: ErrorSchema,
};

/** Reads a dotted path such as "data.0.name" from a JSON body. */
const field = (body: unknown, path: string): unknown =>
  path.split('.').reduce<any>((obj, key) => (obj == null ? undefined : obj[key]), body);

const remember = async (ctx: ScenarioContext, res: ScenarioContext['response']) => {
  ctx.response = res;
  const text = await res!.text();
  try {
    ctx.body = JSON.parse(text);
  } catch {
    ctx.body = text;
  }
};

const authHeader = (ctx: ScenarioContext) => (ctx.token ? { Authorization: `Bearer ${ctx.token}` } : undefined);

// ---------- Setup ----------

Given('I am authenticated as {string}', async ({ api, ctx }, role: string) => {
  ctx.token = await api.login(users[role as keyof typeof users]);
});

Given('I have a new empty cart', async ({ api, ctx }) => {
  ctx.cartId = await api.createCart();
});

When('I add {int} of an in-stock product to the cart', async ({ api, ctx }, qty: number) => {
  ctx.product = await api.findBuyableProduct();
  await api.addToCart(ctx.cartId!, ctx.product.id, qty);
});

// ---------- Requests ----------

When('I send a GET request to {string}', async ({ request, ctx }, path: string) => {
  await remember(ctx, await request.get(path, { headers: authHeader(ctx) }));
});

When('I send a GET request to the cart', async ({ request, ctx }) => {
  await remember(ctx, await request.get(`/carts/${ctx.cartId}`));
});

When('I log in with email {string} and password {string}', async ({ request, ctx }, email: string, password: string) => {
  // Guard: Toolshop locks an account after 3 failed logins. Never send a wrong password to an account
  // other scenarios sign in with; use "I log in as "lockoutTarget" with a wrong password" instead.
  const shared = Object.entries(users).find(([role, u]) => role !== 'lockoutTarget' && u.email === email);
  if (shared && shared[1].password !== password) {
    throw new Error(`Refusing a wrong password for shared account "${shared[0]}" (it would lock after 3 tries). Use the lockoutTarget step.`);
  }
  await remember(ctx, await request.post('/users/login', { data: { email, password } }));
});

When('I log in as {string} with a wrong password', async ({ request, ctx }, role: string) => {
  const user = users[role as keyof typeof users];
  await remember(ctx, await request.post('/users/login', { data: { email: user.email, password: 'not-the-password' } }));
});

// ---------- Assertions ----------

Then('the response status should be {int}', async ({ ctx }, status: number) => {
  expect(ctx.response!.status(), JSON.stringify(ctx.body)?.slice(0, 300)).toBe(status);
});

Then('the login should be refused as unauthorized or locked', async ({ ctx }) => {
  const status = ctx.response!.status();
  expect([401, 423], `status ${status}`).toContain(status);
  const error = String((ctx.body as { error?: string })?.error ?? '');
  expect(error).toMatch(status === 401 ? /^Unauthorized$/ : /Account locked/);
});

Then('the response should match the {string} schema', async ({ ctx }, name: string) => {
  const schema = schemas[name];
  if (!schema) throw new Error(`Unknown schema "${name}". Use one of: ${Object.keys(schemas).join(', ')}`);
  const result = schema.safeParse(ctx.body);
  expect(result.success, result.success ? '' : JSON.stringify(result.error.issues, null, 2)).toBe(true);
});

Then('the response field {string} should equal {int}', async ({ ctx }, path: string, value: number) => {
  expect(field(ctx.body, path)).toBe(value);
});

Then('the response field {string} should equal {string}', async ({ ctx }, path: string, value: string) => {
  expect(field(ctx.body, path)).toBe(value);
});

Then('the response field {string} should contain {string}', async ({ ctx }, path: string, value: string) => {
  expect(String(field(ctx.body, path)).toLowerCase()).toContain(value.toLowerCase());
});

Then('every product in the response should mention {string}', async ({ ctx }, term: string) => {
  const { data } = PaginatedProductsSchema.parse(ctx.body);
  expect(data.length).toBeGreaterThan(0);
  for (const p of data) expect(`${p.name} ${p.description}`.toLowerCase()).toContain(term.toLowerCase());
});

Then('the cart should contain {int} line with quantity {int}', async ({ ctx }, lines: number, qty: number) => {
  const cart = CartSchema.parse(ctx.body);
  expect(cart.cart_items).toHaveLength(lines);
  expect(cart.cart_items[0]).toMatchObject({ product_id: ctx.product!.id, quantity: qty });
});
