"use client";

// Picks the logger this device is set to. The mode lives in localStorage
// (lib/logger-mode.ts) and is flipped from the client settings panel.

import { useLoggerMode } from "@/lib/logger-mode";
import { FocusWorkoutLogger } from "./focus-logger";
import { WorkoutLogger } from "./workout-logger";

export function Logger({ scheduledWorkoutId }: { scheduledWorkoutId: string }) {
  const [mode] = useLoggerMode();
  return mode === "classic"
    ? <WorkoutLogger scheduledWorkoutId={scheduledWorkoutId} />
    : <FocusWorkoutLogger scheduledWorkoutId={scheduledWorkoutId} />;
}
