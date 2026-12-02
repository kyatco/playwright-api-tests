import type { APIResponse } from '@playwright/test';
import { createBdd, test as bddBase } from 'playwright-bdd';
import type { Product } from '../src/schemas';
import { ToolshopApi } from '../src/ToolshopApi';

/** Per-scenario state shared between steps (the Cucumber "world"). */
export type ScenarioContext = {
  response?: APIResponse;
  body?: unknown;
  token?: string;
  cartId?: string;
  product?: Product;
};

export const test = bddBase.extend<{ api: ToolshopApi; ctx: ScenarioContext }>({
  api: async ({ request }, use) => use(new ToolshopApi(request)),
  ctx: async ({}, use) => use({}),
});

export const { Given, When, Then } = createBdd(test);
