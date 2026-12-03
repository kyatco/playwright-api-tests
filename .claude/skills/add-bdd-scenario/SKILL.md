---
name: add-bdd-scenario
description: Add a new Gherkin scenario to the Toolshop API BDD suite (features/*.feature), reusing the generic HTTP steps and Zod schemas. Use when asked to add or extend a BDD scenario, feature file, or step definition in this repo.
---

# Add a BDD scenario (Toolshop API)

Follow CLAUDE.md for all conventions. This skill is the step-by-step procedure.

## 1. Understand the request
- Restate it in one sentence: which endpoint, which caller (anonymous / which role), which expected result.
- Pick the feature file: `products.feature`, `catalog-data.feature` (brands, categories),
  `auth-and-cart.feature`. Only create a new file for a genuinely new area.
- Check the real response first: `curl -s "https://api.practicesoftwaretesting.com/<path>" | head -c 1500`.

## 2. Reuse before you write
- Run `npm run bdd:steps`. Most API scenarios need only the generic steps:
  `When I send a GET request to "..."`, `Then the response status should be ...`,
  `And the response should match the "..." schema`, `And the response field "a.b.0" should equal / contain ...`.
- Setup steps exist for auth (`Given I am authenticated as "customer"`) and carts.

## 3. Write the scenario
- Tag `@smoke` (critical, fast) or `@regression`. Keep the feature-level tags.
- Use `Scenario Outline` + `Examples` when only data changes.
- Success responses: always include a schema check. Error responses: status plus a message field.
- Wrong passwords only with `"lockoutTarget"` (accounts lock after 3 failed logins).

## 4. Add missing pieces (only if needed)
- New response shape → Zod schema in `src/schemas.ts` (`.passthrough()`), then register it in the `schemas` map
  in `steps/api.steps.ts` under a readable name.
- New step → `steps/api.steps.ts`, generic and reusable (parameters, not hard-coded values). Store responses with
  the `remember()` helper; shared state in `ctx`. Import `Given/When/Then` from `./fixtures`.

## 5. Verify
```bash
npm run typecheck
npx bddgen && npx playwright test --project=api-bdd -g "<scenario name>"
```
- Prove it can fail: change one expected value (status or field), run it, confirm it goes red with a clear
  message, then change it back and run again (green).

## 6. Report
- Feature file and scenario name, new or changed steps and schemas.
- Commands run and results (pass, the deliberate fail, pass).
- Suggest running the `test-reviewer` agent on the change. Don't commit unless asked; never push.
