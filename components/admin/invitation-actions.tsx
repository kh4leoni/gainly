"use client";

import { useState, useTransition } from "react";
import { inviteCoach, revokeCoachInvitation, resendCoachInvitation } from "@/app/admin/actions";

export function InviteCoachForm() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (!email.trim()) return;
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await inviteCoach(email, name);
        if (res.type === "invited") {
          setStatus("Kutsu lähetetty.");
          setEmail("");
          setName("");
        } else if (res.type === "pending") {
          setStatus("Tälle sähköpostille on jo avoin kutsu.");
        } else {
          setStatus("Sähköposti on jo käytössä olemassa olevalla käyttäjällä.");
        }
      } catch {
        setStatus("Kutsun lähetys epäonnistui.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="text-sm font-medium">Kutsu uusi valmentaja</h2>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="sähköposti"
        className="h-10 rounded-lg border bg-background px-3 text-sm"
      />
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="nimi (valinnainen)"
        className="h-10 rounded-lg border bg-background px-3 text-sm"
      />
      <button
        type="button"
        onClick={submit}
        disabled={pending || !email.trim()}
        className="h-10 rounded-lg bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {pending ? "Lähetetään…" : "Lähetä kutsu"}
      </button>
      {status && <p className="text-xs text-muted-foreground">{status}</p>}
    </div>
  );
}

export function PendingInvitationRow({ id, email }: { id: string; email: string }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            try {
              await resendCoachInvitation(id);
              setStatus("Lähetetty uudelleen.");
            } catch {
              setStatus("Epäonnistui.");
            }
          })
        }
        className="text-sm underline disabled:opacity-50"
      >
        Lähetä uudelleen
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            try {
              await revokeCoachInvitation(id);
            } catch {
              setStatus("Epäonnistui.");
            }
          })
        }
        className="text-sm text-destructive underline disabled:opacity-50"
      >
        Peru
      </button>
      {status && <span className="text-xs text-muted-foreground">{status}</span>}
      <span className="sr-only">{email}</span>
    </div>
  );
}
