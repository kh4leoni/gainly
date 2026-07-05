"use client";

import { useState, useTransition } from "react";
import { setCoachTier } from "@/app/admin/actions";
import { TIERS, TIER_KEYS, type Tier } from "@/lib/tiers";

export function TierSelect({ coachId, current }: { coachId: string; current: Tier }) {
  const [value, setValue] = useState<Tier>(current);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function change(next: Tier) {
    setValue(next);
    setError(null);
    startTransition(async () => {
      try {
        await setCoachTier(coachId, next);
      } catch {
        setValue(current);
        setError("Tason vaihto epäonnistui.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <select
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value as Tier)}
        className="h-10 rounded-lg border bg-background px-3 text-sm disabled:opacity-50"
      >
        {TIER_KEYS.map((t) => (
          <option key={t} value={t}>
            {TIERS[t].label} — {TIERS[t].limit ?? "∞"} asiakasta, {TIERS[t].priceEur} €/kk
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
