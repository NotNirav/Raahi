import fs from 'node:fs';
import path from 'node:path';
import { E2E_ROOT, FEATURES, GATES } from './config.mjs';

export function buildReport({ baseUrl, results, startedAt, finishedAt }) {
  const passed = results.filter((r) => r.status === 'passed').length;
  const failed = results.filter((r) => r.status === 'failed').length;

  const byTier = {};
  for (const tier of [1, 2, 3, 4]) {
    const sub = results.filter((r) => r.tier === tier);
    byTier[`tier${tier}`] = {
      total: sub.length,
      passed: sub.filter((r) => r.status === 'passed').length,
      failed: sub.filter((r) => r.status === 'failed').length,
    };
  }

  const byFeature = {};
  for (const f of FEATURES) {
    const sub = results.filter((r) => r.featureIds.includes(f));
    byFeature[f] = {
      total: sub.length,
      passed: sub.filter((r) => r.status === 'passed').length,
      failed: sub.filter((r) => r.status === 'failed').length,
    };
  }

  const byGate = {};
  for (const g of GATES) {
    const sub = results.filter((r) => r.gateIds.includes(g));
    byGate[g] = {
      total: sub.length,
      passed: sub.filter((r) => r.status === 'passed').length,
      failed: sub.filter((r) => r.status === 'failed').length,
    };
  }

  const failures = results
    .filter((r) => r.status === 'failed')
    .map((r) => ({
      id: r.id,
      tier: r.tier,
      featureIds: r.featureIds,
      gateIds: r.gateIds,
      description: r.description,
      durationMs: r.durationMs,
      error: r.error,
    }));

  return {
    baseUrl,
    startedAt,
    finishedAt,
    durationMs: new Date(finishedAt).getTime() - new Date(startedAt).getTime(),
    summary: {
      total: results.length,
      passed,
      failed,
    },
    byTier,
    byFeature,
    byGate,
    failures,
    results,
  };
}

export function writeJsonReport(report, filename = 'report.json') {
  const outPath = path.join(E2E_ROOT, filename);
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
  return outPath;
}

export function printReport(report, { jsonOnly = false } = {}) {
  if (jsonOnly) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('\n============================================================');
  console.log('Raahi MVP Opaque-Box E2E Report');
  console.log(`Target:   ${report.baseUrl}`);
  console.log(`Duration: ${(report.durationMs / 1000).toFixed(2)}s`);
  console.log(
    `Total:    ${report.summary.passed}/${report.summary.total} passed, ${report.summary.failed} failed`
  );
  console.log('------------------------------------------------------------');

  for (const [k, v] of Object.entries(report.byTier)) {
    if (v.total > 0) {
      console.log(`  ${k.toUpperCase()}: ${v.passed}/${v.total} passed (${v.failed} failed)`);
    }
  }

  console.log('  Gates:');
  for (const [g, v] of Object.entries(report.byGate)) {
    if (v.total > 0) {
      console.log(`    ${g}: ${v.passed}/${v.total} passed (${v.failed} failed)`);
    }
  }

  if (report.failures.length > 0) {
    console.log('\nFailures:');
    for (const f of report.failures) {
      console.log(`  [FAIL] ${f.id} (${f.featureIds.join(',')}): ${f.description}`);
      console.log(`         ${f.error}`);
    }
  }
  console.log('============================================================\n');
}
