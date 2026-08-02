"use client";

import { useState } from "react";
import { OhjelmaView } from "@/components/client/ohjelma-view";
import { ClientMealPlanView } from "@/components/client/meal-plan-view";
import { AppHeader } from "@/components/client/app-header";
import { Segmented } from "@/components/client/header-controls";
import type { MealPlanFull } from "@/lib/queries/meals";

const TABS = [
  { value: "treeni", label: "Treeni" },
  { value: "ruoka",  label: "Ruokavalio" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export function OhjelmaTabs({
  clientId,
  mealPlan,
}: {
  clientId: string;
  mealPlan: MealPlanFull | null;
}) {
  const [tab, setTab] = useState<Tab>("treeni");

  // The header panel belongs to whichever view is showing, because the
  // training tab appends its own block/week summary under this control.
  // Passing the node down keeps tab state here without splitting the panel
  // across two components.
  const tabsControl = (
    <Segmented options={TABS} value={tab} onChange={setTab} style={{ marginTop: 18 }} />
  );

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      {tab === "treeni" ? (
        <OhjelmaView clientId={clientId} headerExtra={tabsControl} />
      ) : (
        <>
          <AppHeader title="Ohjelma">{tabsControl}</AppHeader>
          <ClientMealPlanView plan={mealPlan} />
        </>
      )}
    </div>
  );
}
