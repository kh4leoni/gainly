// Manual subscription tiers. Source of truth for limits lives in the DB
// (coach_client_limit); this mirror drives UI copy and the soft check in
// inviteClient. Keep in sync with 20260705000200_subscription_tier.sql.
export const TIERS = {
  aloitus: { label: "Aloitus", limit: 10, priceEur: 39 },
  kasvu: { label: "Kasvu", limit: 50, priceEur: 59 },
  rajaton: { label: "Rajaton", limit: null, priceEur: 99 },
} as const;

export type Tier = keyof typeof TIERS;

export const TIER_KEYS = Object.keys(TIERS) as Tier[];

export function isTier(value: string): value is Tier {
  return value in TIERS;
}
