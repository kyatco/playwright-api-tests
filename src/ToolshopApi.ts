import { expect, type APIRequestContext } from '@playwright/test';
import { env } from '../config/env';
import type { Credentials } from '../data/users';
import { LoginResponseSchema, PaginatedProductsSchema, type Product } from './schemas';

/**
 * Thin client over the Toolshop REST API.
 * Used by API specs and by web specs for fast test-data setup (login, carts, product lookup).
 */
export class ToolshopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseUrl = env.apiUrl,
  ) {}

  private url(path: string) {
    return `${this.baseUrl}${path}`;
  }

  async login(user: Credentials): Promise<string> {
    const res = await this.request.post(this.url('/users/login'), {
      data: { email: user.email, password: user.password },
    });
    expect(res.status(), `login as ${user.email}`).toBe(200);
    return LoginResponseSchema.parse(await res.json()).access_token;
  }

  async searchProducts(query: string): Promise<Product[]> {
    const res = await this.request.get(this.url('/products/search'), { params: { q: query } });
    expect(res.ok()).toBeTruthy();
    return PaginatedProductsSchema.parse(await res.json()).data;
  }

  /** First product that can be bought (in stock, not a rental). */
  async findBuyableProduct(): Promise<Product> {
    const res = await this.request.get(this.url('/products'), { params: { page: 1 } });
    expect(res.ok()).toBeTruthy();
    const product = PaginatedProductsSchema.parse(await res.json()).data.find((p) => p.in_stock && !p.is_rental);
    if (!product) throw new Error('No buyable product found on page 1');
    return product;
  }

  async createCart(): Promise<string> {
    const res = await this.request.post(this.url('/carts'));
    expect(res.status()).toBe(201);
    return (await res.json()).id as string;
  }

  async addToCart(cartId: string, productId: string, quantity = 1) {
    const res = await this.request.post(this.url(`/carts/${cartId}`), {
      data: { product_id: productId, quantity },
    });
    expect(res.ok(), `add ${productId} to cart`).toBeTruthy();
  }
}
