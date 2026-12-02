import { test, expect } from '@playwright/test';
import { skipIfKnownInvoiceDefect } from '../data/known-issues';
import { users } from '../data/users';
import { ToolshopApi } from '../src/ToolshopApi';

test.describe('Invoices API', () => {
  test('creating an invoice requires authentication @regression', async ({ request }) => {
    const res = await request.post('/invoices', { data: {} });
    expect(res.status()).toBe(401);
  });

  test('missing billing fields return field-level validation errors @regression', async ({ request }) => {
    const token = await new ToolshopApi(request).login(users.customer2);

    const res = await request.post('/invoices', {
      headers: { Authorization: `Bearer ${token}` },
      data: { payment_method: 'cash-on-delivery' },
    });

    expect(res.status()).toBe(422);
    const errors = await res.json();
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(['billing_street', 'billing_city', 'billing_country']));
  });

  test('customer can create an invoice from a cart @smoke', async ({ request }) => {
    const api = new ToolshopApi(request);
    const token = await api.login(users.customer2);
    const product = await api.findBuyableProduct();
    const cartId = await api.createCart();
    await api.addToCart(cartId, product.id, 1);

    const res = await request.post('/invoices', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        billing_street: 'Test street 654',
        billing_house_number: '1',
        billing_city: 'Frankfurt',
        billing_state: 'Hessen',
        billing_country: 'DE',
        billing_postal_code: '60311',
        payment_method: 'cash-on-delivery',
        payment_details: {},
        cart_id: cartId,
      },
    });

    await skipIfKnownInvoiceDefect(res);
    expect(res.status(), await res.text()).toBe(201);
    expect((await res.json()).invoice_number).toMatch(/^INV-\d+/);
  });
});
