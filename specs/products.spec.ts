import { test, expect } from '@playwright/test';
import { z } from 'zod';
import {
  BrandSchema,
  CategoryTreeSchema,
  ErrorSchema,
  PaginatedProductsSchema,
  ProductSchema,
} from '../src/schemas';

test.describe('Products API', () => {
  test('product list is paginated and matches the contract @smoke', async ({ request }) => {
    const res = await request.get('/products', { params: { page: 1 } });

    expect(res.status()).toBe(200);
    const body = PaginatedProductsSchema.parse(await res.json());
    expect(body.current_page).toBe(1);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.length).toBeLessThanOrEqual(body.per_page);
  });

  test('pages do not overlap @regression', async ({ request }) => {
    const [p1, p2] = await Promise.all(
      [1, 2].map(async (page) =>
        PaginatedProductsSchema.parse(await (await request.get('/products', { params: { page } })).json()),
      ),
    );

    const ids1 = new Set(p1.data.map((p) => p.id));
    expect(p2.data.some((p) => ids1.has(p.id))).toBe(false);
  });

  test('product detail returns the same product as the list @smoke', async ({ request }) => {
    const list = PaginatedProductsSchema.parse(await (await request.get('/products')).json());
    const first = list.data[0];

    const res = await request.get(`/products/${first.id}`);

    expect(res.status()).toBe(200);
    const detail = ProductSchema.parse(await res.json());
    expect(detail).toMatchObject({ id: first.id, name: first.name, price: first.price });
  });

  const searches = ['pliers', 'hammer', 'saw'];
  for (const q of searches) {
    test(`search "${q}" returns only matching products @regression`, async ({ request }) => {
      const res = await request.get('/products/search', { params: { q } });

      expect(res.status()).toBe(200);
      const { data } = PaginatedProductsSchema.parse(await res.json());
      expect(data.length).toBeGreaterThan(0);
      for (const p of data) {
        expect(`${p.name} ${p.description}`.toLowerCase()).toContain(q);
      }
    });
  }

  test('search with no matches returns an empty list @regression', async ({ request }) => {
    const res = await request.get('/products/search', { params: { q: 'zzz-no-such-tool-zzz' } });

    expect(res.status()).toBe(200);
    expect(PaginatedProductsSchema.parse(await res.json()).data).toHaveLength(0);
  });

  test('sorting by price ascending is ordered @regression', async ({ request }) => {
    const res = await request.get('/products', { params: { sort: 'price,asc' } });

    const prices = PaginatedProductsSchema.parse(await res.json()).data.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('unknown product id returns 404 with a message @regression', async ({ request }) => {
    const res = await request.get('/products/does-not-exist');

    expect(res.status()).toBe(404);
    expect(ErrorSchema.parse(await res.json()).message).toMatch(/not found/i);
  });

  test('brands and category tree match their contracts @regression', async ({ request }) => {
    const [brands, tree] = await Promise.all([request.get('/brands'), request.get('/categories/tree')]);

    expect(brands.status()).toBe(200);
    expect(z.array(BrandSchema).parse(await brands.json()).length).toBeGreaterThan(0);

    expect(tree.status()).toBe(200);
    const categories = CategoryTreeSchema.parse(await tree.json());
    expect(categories.map((c) => c.slug)).toEqual(expect.arrayContaining(['hand-tools', 'power-tools']));
  });
});
