// Server-only policy. Inputs must be read from verified payment and submission
// records for the canonical account, never from a browser request.
export const PLACEMENT_PASS_PRODUCT = 'placement-7-day-crash-pass';
const paidDays = [2, 3, 4, 5, 6, 7] as const;

export type PlacementPassEvidence = {
  accountId: string;
  product: string;
  currency: string;
  amountMinor: number;
  paymentStatus: 'settled' | 'pending' | 'failed' | 'refunded';
  startsAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
};

export type PlacementDayOneEvidence = {
  accountId: string;
  kind: string;
  status: 'verified_complete' | 'pending' | 'failed';
};

export type PlacementAccessEvidence = {
  accountId: string;
  nowMs: number;
  pass: PlacementPassEvidence | null | 'unavailable';
  dayOne: PlacementDayOneEvidence | null;
};

function passStatus(accountId: string, nowMs: number, pass: PlacementAccessEvidence['pass']) {
  if (pass === 'unavailable' || !accountId || !Number.isFinite(nowMs)) return 'unavailable';
  if (!pass || pass.accountId !== accountId || pass.product !== PLACEMENT_PASS_PRODUCT ||
      pass.currency !== 'INR' || pass.amountMinor !== 41100 || pass.revokedAtMs !== null) return 'inactive';
  if (pass.paymentStatus === 'pending' || pass.paymentStatus === 'failed') return pass.paymentStatus;
  if (pass.paymentStatus !== 'settled' || !Number.isFinite(pass.startsAtMs) ||
      !Number.isFinite(pass.expiresAtMs) || pass.startsAtMs > nowMs ||
      nowMs >= pass.expiresAtMs) return 'inactive';
  return 'active';
}

export function derivePlacementAccess({ accountId, nowMs, pass, dayOne }: PlacementAccessEvidence) {
  const status = passStatus(accountId, nowMs, pass);
  const day1Completed = Boolean(accountId && dayOne?.accountId === accountId &&
    dayOne.kind === 'placement-day-1' && dayOne.status === 'verified_complete');
  return {
    version: 1 as const,
    passStatus: status,
    day1Completed,
    unlockedPaidDays: status === 'active' ? paidDays : ([] as const),
    canBookRejectionAudit: status === 'active' && day1Completed,
  };
}
