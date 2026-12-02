# API Tests

[![API Tests](https://github.com/kyatco/playwright-api-tests/actions/workflows/tests.yml/badge.svg)](https://github.com/kyatco/playwright-api-tests/actions/workflows/tests.yml)

REST API automation for the [Toolshop API](https://api.practicesoftwaretesting.com/api/documentation), using
Playwright's `request` client, zod contract schemas, and BDD with playwright-bdd.

| Suite | Style | Tests |
|---|---|---|
| `api` | Code-first specs (`specs/`) | 24 |
| `api-bdd` | Gherkin features (`features/`) | 11 scenarios |

## Run

```bash
npm install
npm test               # specs + BDD
npm run test:smoke     # @smoke only
npm run test:ui        # Playwright UI mode
npm run report         # open the HTML report
```

| Command | What it does |
|---|---|
| `npm run test:specs` / `test:bdd` | One style only |
| `npm run bdd:gen` | Convert `features/*.feature` → specs in `.features-gen/` |
| `npm run bdd:steps` | List every available step, for writing new features |
| `npm run typecheck` | TypeScript check |
| `TARGET=local npm test` / `API_URL=... npm test` | Point at another environment |

Docker: `docker compose run --rm tests --grep @smoke`

## CI (GitHub Actions)

`.github/workflows/tests.yml` runs on every push, every pull request, nightly, and on demand (**Actions → API tests →
Run workflow**, with tag options). It runs the same Docker container as local runs, then:
- writes a pass/fail table (failures and known-issue skips) to the run page
- uploads the HTML report and `test-results/` (JUnit, JSON, `summary.json`) as artifacts
- publishes the latest main/nightly report to GitHub Pages: https://kyatco.github.io/playwright-api-tests/

## Layout

```
features/        *.feature: Gherkin scenarios (edit these)
steps/           step definitions + BDD fixtures (per-scenario context)
specs/           code-first Playwright specs
src/             ToolshopApi client + zod response schemas
config/env.ts    environment switching
data/            demo users, known-issue handling
```

## Highlights

- **Contract testing**: zod schemas fail on missing, renamed, or wrong-typed fields (`src/schemas.ts`)
- **Generic REST steps**: write new API scenarios without code:
  ```gherkin
  When I send a GET request to "/brands"
  Then the response status should be 200
  And the response field "0.name" should equal "ForgeFlex Tools"
  ```
- **Negative testing**: invalid logins, missing auth, tampered token, unknown IDs, validation errors
- **Account-lockout safe**: Toolshop locks an account after 3 failed logins (`423 Account locked`). Wrong-password
  tests only target a spare account (`lockoutTarget`, which no passing test uses) and accept 401 or 423, and the
  generic login step refuses a wrong password for a shared account. So repeated or parallel runs can't lock the
  accounts other tests depend on.
- **Data-driven**: Scenario Outlines and parameterized specs
- **Known defect tracking**: `data/known-issues.ts` (see below)

## Writing a new scenario

1. Run `npm run bdd:steps` to see the available sentences
2. Add a `.feature` file in `features/`
3. Run `npm run bdd:gen`. If a sentence has no step yet, it prints a ready-to-paste TypeScript stub to add in `steps/`
   (`.feature` edits are picked up automatically: every npm test script, Docker, and CI run `bddgen` first)
4. Run `npm run test:bdd`

## Known defect found by this suite

The hosted Toolshop checkout is **intermittently broken**: `POST /invoices` sometimes rejects valid billing
addresses with a 422 on `billing_*` fields (e.g. *"The city does not belong to the selected country"*). Seen
2026-12-02. When exactly that 422 occurs, the test is skipped with a `known-issue` annotation and the response
body; any other error still fails it.

## Related repositories

- **qa-portfolio-site**: the portfolio and Automation Lab that runs this suite
- **playwright-web-tests**: web UI suite
- **maestro-mobile-tests**: native Android suite
