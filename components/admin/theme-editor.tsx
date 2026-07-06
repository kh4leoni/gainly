"use client";

import { useRef, useState, useTransition } from "react";
import { setCoachTheme, uploadCoachLogo, removeCoachLogo } from "@/app/admin/actions";

export function ThemeEditor({
  coachId,
  initial,
  logoUrl,
}: {
  coachId: string;
  initial: { coBrandEnabled: boolean; label: string | null; brandColor: string | null };
  logoUrl: string | null;
}) {
  const [enabled, setEnabled] = useState(initial.coBrandEnabled);
  const [label, setLabel] = useState(initial.label ?? "");
  const [color, setColor] = useState(initial.brandColor ?? "#FF1D8C");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function save() {
    setStatus(null);
    startTransition(async () => {
      try {
        await setCoachTheme(coachId, {
          coBrandEnabled: enabled,
          label: label.trim() || null,
          brandColor: enabled ? color : null,
        });
        setStatus("Tallennettu.");
      } catch {
        setStatus("Tallennus epäonnistui.");
      }
    });
  }

  function upload(file: File) {
    setStatus(null);
    const fd = new FormData();
    fd.append("logo", file);
    startTransition(async () => {
      try {
        await uploadCoachLogo(coachId, fd);
        setStatus("Logo ladattu.");
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Lataus epäonnistui.");
      } finally {
        if (fileRef.current) fileRef.current.value = "";
      }
    });
  }

  function removeLogo() {
    setStatus(null);
    startTransition(async () => {
      try {
        await removeCoachLogo(coachId);
        setStatus("Logo poistettu.");
      } catch {
        setStatus("Poisto epäonnistui.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border p-4">
      <label className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium">Co-brand käytössä</span>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="h-5 w-5 accent-primary"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Label</span>
        <input
          type="text"
          value={label}
          maxLength={60}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="esim. Fanni Savela"
          className="h-10 rounded-lg border bg-background px-3 text-sm"
        />
        <span className="text-xs text-muted-foreground">
          Näkyy muodossa &quot;Gainly × Label&quot;.
        </span>
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Aksenttiväri</span>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={color}
            disabled={!enabled}
            onChange={(e) => setColor(e.target.value)}
            className="h-10 w-14 cursor-pointer rounded-lg border bg-background disabled:opacity-40"
          />
          <span className="font-mono text-sm text-muted-foreground">{color}</span>
        </div>
      </label>

      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="h-10 rounded-lg bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {pending ? "Tallennetaan…" : "Tallenna teema"}
      </button>

      <div className="flex flex-col gap-2 border-t pt-4">
        <span className="text-sm font-medium">Logo</span>
        {logoUrl ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt="Logo" className="h-10 max-w-40 rounded object-contain" />
            <button
              type="button"
              onClick={removeLogo}
              disabled={pending}
              className="text-sm text-destructive underline disabled:opacity-50"
            >
              Poista
            </button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Ei omaa logoa — käytetään Gainly-logoa.</span>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={pending}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
          }}
          className="text-sm"
        />
        <span className="text-xs text-muted-foreground">
          PNG, JPEG tai WebP, max 1 MB. Läpinäkyvä tausta, rajattu tiukasti ilman
          tyhjää reunaa. Korkeus vähintään 208 px — neliölogo esim. 512×512,
          leveä logo esim. 720×208.
        </span>
      </div>

      {status && <p className="text-xs text-muted-foreground">{status}</p>}
    </div>
  );
}
