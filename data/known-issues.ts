import { test } from '@playwright/test';

/** Works with both API responses (request fixture) and browser responses (page.waitForResponse). */
type AnyResponse = { status(): number; text(): Promise<string> };

/**
 * Known defect in the hosted Toolshop app (first seen 2026-12-02, intermittent):
 * POST /invoices randomly rejects valid billing addresses with a 422 on billing_* fields, e.g.
 *   {"billing_country":["... The city does not belong to the selected country."]}
 *   {"billing_postal_code":["The billing postal code field must be a string."]}
 * Reproduced for PH, NL, DE and US addresses and the account's own saved address; other runs return 201.
 *
 * When this happens the test is skipped with a "known-issue" annotation (the response body is shown in
 * the report) instead of failing the build. Any other non-201 response still fails the test.
 */
export async function skipIfKnownInvoiceDefect(res: AnyResponse) {
  if (res.status() !== 422) return;
  const body = await res.text();
  let fields: string[] = [];
  try {
    fields = Object.keys(JSON.parse(body));
  } catch {
    return;
  }
  if (fields.length === 0 || !fields.every((f) => f.startsWith('billing_'))) return;

  test.info().annotations.push({ type: 'known-issue', description: `Toolshop address validation defect: 422 ${body}` });
  test.skip(true, `Known Toolshop defect: POST /invoices rejected a valid address (422 ${fields.join(', ')})`);
}
