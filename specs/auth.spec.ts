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

  test('login is rejected with an unknown email @regression', async ({ request }) => {
    const res = await request.post('/users/login', { data: { email: 'nobody@example.com', password: 'welcome01' } });

    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  test('login is rejected with a wrong password @regression', async ({ request }) => {
    // Uses a spare account: Toolshop locks an account after 3 failed logins, so this must never hit the
    // accounts other tests sign in with. After repeated runs the spare account may already be locked,
    // which is also a correct refusal.
    const res = await request.post('/users/login', {
      data: { email: users.lockoutTarget.email, password: 'not-the-password' },
    });

    expect([401, 423], `status ${res.status()}`).toContain(res.status());
    const { error } = await res.json();
    expect(error).toMatch(res.status() === 401 ? /^Unauthorized$/ : /Account locked/);
  });

  test('profile endpoint requires authentication @regression', async ({ request }) => {
    const res = await request.get('/users/me');
    expect(res.status()).toBe(401);
  });

  test('a tampered token is rejected @regression', async ({ request }) => {
    const res = await request.get('/users/me', { headers: { Authorization: 'Bearer abc.def.ghi' } });
    expect(res.status()).toBe(401);
  });
});
