import { test, expect } from '@playwright/test';
import { ToolshopApi } from '../src/ToolshopApi';
import { CartSchema } from '../src/schemas';

test.describe('Carts API', () => {
  test('create a cart, add a product, and read it back @smoke', async ({ request }) => {
    const api = new ToolshopApi(request);
    const product = await api.findBuyableProduct();

    const cartId = await api.createCart();
    await api.addToCart(cartId, product.id, 2);

    const res = await request.get(`/carts/${cartId}`);
    expect(res.status()).toBe(200);
    const cart = CartSchema.parse(await res.json());
    expect(cart.id).toBe(cartId);
    expect(cart.cart_items).toHaveLength(1);
    expect(cart.cart_items[0]).toMatchObject({ product_id: product.id, quantity: 2 });
  });

  test('adding the same product again updates the quantity @regression', async ({ request }) => {
    const api = new ToolshopApi(request);
    const product = await api.findBuyableProduct();
    const cartId = await api.createCart();

    await api.addToCart(cartId, product.id, 1);
    await api.addToCart(cartId, product.id, 2);

    const cart = CartSchema.parse(await (await request.get(`/carts/${cartId}`)).json());
    expect(cart.cart_items).toHaveLength(1);
    expect(cart.cart_items[0].quantity).toBe(3);
  });

  test('a product can be removed from the cart @regression', async ({ request }) => {
    const api = new ToolshopApi(request);
    const product = await api.findBuyableProduct();
    const cartId = await api.createCart();
    await api.addToCart(cartId, product.id, 1);

    const del = await request.delete(`/carts/${cartId}/product/${product.id}`);
    expect(del.status()).toBe(204);

    const cart = CartSchema.parse(await (await request.get(`/carts/${cartId}`)).json());
    expect(cart.cart_items).toHaveLength(0);
  });

  test('adding a non-existent product is rejected @regression', async ({ request }) => {
    const api = new ToolshopApi(request);
    const cartId = await api.createCart();

    const res = await request.post(`/carts/${cartId}`, { data: { product_id: 'no-such-product', quantity: 1 } });

    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

  test('unknown cart id returns 404 @regression', async ({ request }) => {
    const res = await request.get('/carts/no-such-cart');
    expect(res.status()).toBe(404);
  });
});
