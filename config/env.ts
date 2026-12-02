/**
 * Target environments for the Toolshop REST API.
 *  - prod:  the public API
 *  - local: a self-hosted copy started with Docker
 *
 * Pick one with TARGET=prod|local, or override with API_URL.
 */
const targets = {
  prod: 'https://api.practicesoftwaretesting.com',
  local: 'http://localhost:8091',
} as const;

export type Target = keyof typeof targets;

const target = (process.env.TARGET ?? 'prod') as Target;
if (!(target in targets)) {
  throw new Error(`Unknown TARGET "${target}". Use one of: ${Object.keys(targets).join(', ')}`);
}

export const env = {
  target,
  apiUrl: process.env.API_URL ?? targets[target],
};
