"use client";

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";

export type Me = { id: string; full_name: string | null; email?: string | null } | null;

export type CoachTheme = { enabled: boolean; label: string | null; accent: string; logoUrl: string };

export type Coach = {
  name: string | null;
  email: string | null;
  phone: string | null;
  coBrandLabel?: string | null;
  theme?: CoachTheme;
} | null;

type Session = { me: Me; coach: Coach };

const ClientSessionContext = createContext<Session>({ me: null, coach: null });

/**
 * The v6 header panel lives inside each view (it carries view-specific
 * content: segmented controls, search, program meta), but the profile pill
 * it hosts needs the signed-in user and their coach. Rather than thread
 * both props through every page, the shell publishes them here.
 */
export function ClientSessionProvider({ me, coach, children }: Session & { children: ReactNode }) {
  const value = useMemo(() => ({ me, coach }), [me, coach]);
  return (
    <ClientSessionContext.Provider value={value}>
      {children}
    </ClientSessionContext.Provider>
  );
}

export function useClientSession(): Session {
  return useContext(ClientSessionContext);
}
