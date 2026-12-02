// Turns Playwright's JSON report into:
//  - test-results/summary.json  (machine-readable; the portfolio Lab reads this later)
//  - a Markdown table on the GitHub Actions run page ($GITHUB_STEP_SUMMARY)
// Usage: node scripts/ci-summary.mjs [path/to/results.json]
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2] ?? 'test-results/results.json';
if (!existsSync(file)) {
  console.error(`No results at ${file}; did the test run start?`);
  process.exit(0);
}

const report = JSON.parse(readFileSync(file, 'utf8'));
const failures = [];
const skipped = [];

const walk = (suite, parents = []) => {
  const path = suite.title ? [...parents, suite.title] : parents;
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const last = test.results.at(-1);
      const title = [...path.slice(1), spec.title].join(' › ');
      if (test.status === 'unexpected') {
        failures.push({ project: test.projectName, title, error: (last?.error?.message ?? '').replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0] });
      } else if (test.status === 'skipped') {
        const reason = [...(last?.annotations ?? []), ...(test.annotations ?? [])].find((a) => a.type === 'skip')?.description ?? '';
        skipped.push({ project: test.projectName, title, reason });
      }
    }
  }
  for (const child of suite.suites ?? []) walk(child, path);
};
report.suites.forEach((s) => walk(s));

const { expected, unexpected, flaky, skipped: skippedCount, duration } = report.stats;
const summary = {
  status: unexpected > 0 ? 'failed' : 'passed',
  passed: expected,
  failed: unexpected,
  flaky,
  skipped: skippedCount,
  durationMs: Math.round(duration),
  failures,
  skippedTests: skipped,
  runUrl: process.env.GITHUB_SERVER_URL ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null,
};
writeFileSync('test-results/summary.json', JSON.stringify(summary, null, 2));

const icon = summary.status === 'passed' ? '✅' : '❌';
let md = `## ${icon} ${summary.status.toUpperCase()}: ${expected} passed · ${unexpected} failed · ${flaky} flaky · ${skippedCount} skipped (${(duration / 1000).toFixed(1)}s)\n\n`;
if (failures.length) {
  md += `### Failures\n\n| Project | Test | Error |\n|---|---|---|\n`;
  md += failures.map((f) => `| ${f.project} | ${f.title} | \`${f.error.slice(0, 160).replace(/\|/g, '\\|')}\` |`).join('\n') + '\n\n';
}
if (skipped.length) {
  md += `### Skipped\n\n| Project | Test | Reason |\n|---|---|---|\n`;
  md += skipped.map((s) => `| ${s.project} | ${s.title} | ${s.reason.replace(/\|/g, '\\|')} |`).join('\n') + '\n\n';
}
md += `Download the full HTML report (traces, screenshots, video) from **Artifacts** below.\n`;

// Compact result for the portfolio Lab, posted as a `lab-summary` notice annotation (readable via the public API).
if (process.env.GITHUB_ACTIONS) {
  const lab = {
    status: summary.status,
    passed: summary.passed,
    failed: summary.failed,
    skipped: summary.skipped,
    flaky: summary.flaky,
    durationMs: summary.durationMs,
    failures: failures.map((f) => ({ title: f.title, error: f.error.slice(0, 200) })).slice(0, 10),
  };
  const msg = JSON.stringify(lab).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  console.log(`::notice title=lab-summary::${msg}`);
}

console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
