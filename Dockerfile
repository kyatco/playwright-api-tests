# Test runner image. The base image's Playwright version must match @playwright/test in package.json.
FROM mcr.microsoft.com/playwright:v1.65.2-noble

WORKDIR /tests
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ENV CI=true
# Converts features/*.feature to specs (bddgen), then runs Playwright. Extra args are passed through,
# e.g. `--grep @smoke`.
ENTRYPOINT ["sh", "-c", "npx bddgen && npx playwright test \"$@\"", "--"]
