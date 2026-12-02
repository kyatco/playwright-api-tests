import { test, expect } from '@playwright/test';
import { users } from '../data/users';
import { LoginResponseSchema, UserSchema } from '../src/schemas';

test.describe('Auth API', () => {
  test('valid customer can log in and receives a bearer token @smoke', async ({ request }) => {
    const res = await request.post('/users/login', {
      data: { email: users.customer.email, password: users.customer.password },
    });

    expect(res.status()).toBe(200);
    const body = LoginResponseSchema.parse(await res.json());
    expect(body.token_type.toLowerCase()).toBe('bearer');
    expect(body.expires_in).toBeGreaterThan(0);
  });

  test('token gives access to the logged-in user profile @smoke', async ({ request }) => {
    const login = await request.post('/users/login', {
      data: { email: users.customer.email, password: users.customer.password },
    });
    const { access_token } = LoginResponseSchema.parse(await login.json());

    const me = await request.get('/users/me', { headers: { Authorization: `Bearer ${access_token}` } });

    expect(me.status()).toBe(200);
    const profile = UserSchema.parse(await me.json());
    expect(profile).toMatchObject({
      email: users.customer.email,
      first_name: users.customer.firstName,
      last_name: users.customer.lastName,
    });
  });

  const invalidLogins = [
    { name: 'wrong password', data: { email: users.customer.email, password: 'not-the-password' } },
    { name: 'unknown email', data: { email: 'nobody@example.com', password: 'welcome01' } },
  ];

  for (const { name, data } of invalidLogins) {
    test(`login is rejected with ${name} @regression`, async ({ request }) => {
      const res = await request.post('/users/login', { data });

      expect(res.status()).toBe(401);
      expect(await res.json()).toEqual({ error: 'Unauthorized' });
    });
  }

  test('profile endpoint requires authentication @regression', async ({ request }) => {
    const res = await request.get('/users/me');
    expect(res.status()).toBe(401);
  });

  test('a tampered token is rejected @regression', async ({ request }) => {
    const res = await request.get('/users/me', { headers: { Authorization: 'Bearer abc.def.ghi' } });
    expect(res.status()).toBe(401);
  });
});
