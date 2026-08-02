"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";

const SLOT_ID = "client-bottom-slot";

/**
 * The v6 floating pills — rest timer, message composer — stack directly on
 * top of the navbar, inside the same gradient scrim. They belong to a view
 * but must render in the shell's bottom stack, so the shell mounts a target
 * and views portal into it.
 */
export function BottomSlotTarget() {
  return <div id={SLOT_ID} />;
}

export function BottomSlot({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  // The target is rendered by the shell in the same commit, so it only
  // exists from the first effect onwards — render nothing until then.
  useEffect(() => {
    setTarget(document.getElementById(SLOT_ID));
  }, []);

  if (!target) return null;
  return createPortal(children, target);
}
