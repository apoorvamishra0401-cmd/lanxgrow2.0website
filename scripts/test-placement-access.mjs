import assert from 'node:assert/strict';
import { test } from 'node:test';
import { derivePlacementAccess, PLACEMENT_PASS_PRODUCT } from '../supabase/functions/_shared/placement-access.ts';

const pass = {
  accountId: 'learner-a', product: PLACEMENT_PASS_PRODUCT, currency: 'INR',
  amountMinor: 41100, paymentStatus: 'settled', startsAtMs: 100, expiresAtMs: 200,
  revokedAtMs: null,
};
const dayOne = { accountId: 'learner-a', kind: 'placement-day-1', status: 'verified_complete' };
const input = { accountId: 'learner-a', nowMs: 100, pass, dayOne };

test('an active pass opens all paid days together, even before Day 1', () => {
  assert.deepEqual(derivePlacementAccess({ ...input, dayOne: null }), {
    version: 1, passStatus: 'active', day1Completed: false,
    unlockedPaidDays: [2, 3, 4, 5, 6, 7], canBookRejectionAudit: false,
  });
  assert.equal(derivePlacementAccess(input).canBookRejectionAudit, true);
});

for (const [name, change, expected] of [
  ['pending', { paymentStatus: 'pending' }, 'pending'],
  ['failed', { paymentStatus: 'failed' }, 'failed'],
  ['refunded', { paymentStatus: 'refunded' }, 'inactive'],
  ['revoked', { revokedAtMs: 100 }, 'inactive'],
  ['expired at boundary', { expiresAtMs: 100 }, 'inactive'],
  ['future start', { startsAtMs: 101 }, 'inactive'],
  ['invalid expiry', { expiresAtMs: NaN }, 'inactive'],
  ['wrong amount', { amountMinor: 41099 }, 'inactive'],
  ['wrong currency', { currency: 'USD' }, 'inactive'],
  ['other product', { product: 'interview' }, 'inactive'],
  ['another account', { accountId: 'learner-b' }, 'inactive'],
]) {
  test(name + ' locks all paid days and audit', () => {
    assert.deepEqual(derivePlacementAccess({ ...input, pass: { ...pass, ...change } }), {
      version: 1, passStatus: expected, day1Completed: true,
      unlockedPaidDays: [], canBookRejectionAudit: false,
    });
  });
}

test('missing purchase, missing identity and unavailable source fail closed', () => {
  for (const state of [{ pass: null }, { accountId: '' }, { pass: 'unavailable' }]) {
    const result = derivePlacementAccess({ ...input, ...state });
    assert.deepEqual(result.unlockedPaidDays, []);
    assert.equal(result.canBookRejectionAudit, false);
  }
});

test('only a verified Day 1 completion for the same account enables audit', () => {
  for (const change of [{ accountId: 'learner-b' }, { status: 'pending' }, { status: 'failed' }, { kind: 'guest-warm-up' }]) {
    const result = derivePlacementAccess({ ...input, dayOne: { ...dayOne, ...change } });
    assert.deepEqual(result.unlockedPaidDays, [2, 3, 4, 5, 6, 7]);
    assert.equal(result.day1Completed, false);
    assert.equal(result.canBookRejectionAudit, false);
  }
});
