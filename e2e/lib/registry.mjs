import { FEATURES, GATES, normalizeFeatureId, normalizeGateId } from './config.mjs';

export function defineTest({ id, tier, featureIds, gateIds = [], description, run }) {
  if (!id || typeof id !== 'string') throw new Error('Test id is required.');
  if (![1, 2, 3, 4].includes(tier)) throw new Error(`Invalid tier for ${id}: ${tier}`);
  if (!Array.isArray(featureIds) || featureIds.length === 0) {
    throw new Error(`Test ${id} must map to at least one featureId.`);
  }
  if (typeof run !== 'function') {
    throw new Error(`Test ${id} must provide an executable run(env) function.`);
  }
  return {
    id,
    tier,
    featureIds: featureIds.map(normalizeFeatureId),
    gateIds: gateIds.map(normalizeGateId),
    description: description || id,
    run,
  };
}

export function auditRegistry(tests) {
  const seen = new Set();
  const byTier = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const tier1ByFeature = Object.fromEntries(FEATURES.map((f) => [f, 0]));
  const tier2ByFeature = Object.fromEntries(FEATURES.map((f) => [f, 0]));
  const totalByFeature = Object.fromEntries(FEATURES.map((f) => [f, 0]));
  const totalByGate = Object.fromEntries(GATES.map((g) => [g, 0]));

  const errors = [];

  for (const t of tests) {
    if (seen.has(t.id)) {
      errors.push(`Duplicate test ID: ${t.id}`);
    }
    seen.add(t.id);

    if (typeof t.run !== 'function') {
      errors.push(`Test ${t.id} missing executable run function`);
    }

    byTier[t.tier] = (byTier[t.tier] || 0) + 1;

    for (const f of t.featureIds) {
      if (!(f in totalByFeature)) {
        errors.push(`Unknown featureId "${f}" on ${t.id}`);
      } else {
        totalByFeature[f] += 1;
        if (t.tier === 1) tier1ByFeature[f] += 1;
        if (t.tier === 2) tier2ByFeature[f] += 1;
      }
    }

    for (const g of t.gateIds) {
      if (!(g in totalByGate)) {
        errors.push(`Unknown gateId "${g}" on ${t.id}`);
      } else {
        totalByGate[g] += 1;
      }
    }
  }

  if (tests.length !== 282) errors.push(`Expected 282 total cases, found ${tests.length}`);
  if (byTier[1] !== 120) errors.push(`Expected 120 Tier 1 cases, found ${byTier[1]}`);
  if (byTier[2] !== 120) errors.push(`Expected 120 Tier 2 cases, found ${byTier[2]}`);
  if (byTier[3] !== 28) errors.push(`Expected 28 Tier 3 cases, found ${byTier[3]}`);
  if (byTier[4] !== 14) errors.push(`Expected 14 Tier 4 cases, found ${byTier[4]}`);

  for (const f of FEATURES) {
    if (tier1ByFeature[f] < 5) errors.push(`Feature ${f} has < 5 Tier 1 cases (${tier1ByFeature[f]})`);
    if (tier2ByFeature[f] < 5) errors.push(`Feature ${f} has < 5 Tier 2 cases (${tier2ByFeature[f]})`);
  }

  for (const g of GATES) {
    if (totalByGate[g] < 1) errors.push(`Gate ${g} has 0 mapped test cases`);
  }

  return {
    valid: errors.length === 0,
    errors,
    total: tests.length,
    byTier,
    tier1ByFeature,
    tier2ByFeature,
    totalByFeature,
    totalByGate,
    featuresCovered: FEATURES.filter((f) => totalByFeature[f] > 0).length,
    gatesCovered: GATES.filter((g) => totalByGate[g] > 0).length,
  };
}

export function filterTests(tests, opts = {}) {
  return tests.filter((t) => {
    if (opts.tier && t.tier !== opts.tier) return false;
    if (opts.feature && !t.featureIds.includes(opts.feature)) return false;
    if (opts.gate && !t.gateIds.includes(opts.gate)) return false;
    return true;
  });
}
