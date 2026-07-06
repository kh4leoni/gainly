// Per-coach theme resolution. DB columns → what the shells render.
// A logo_path starting with '/' is a bundled public asset (Fanni's
// legacy '/fs collab.png'); anything else is a coach-logos object.

export type CoachTheme = {
  enabled: boolean;
  label: string | null;
  accent: string;
  logoUrl: string;
};

export const DEFAULT_ACCENT = "#FF1D8C";

// Hex → HSL parts for the coach-side shadcn tokens (hsl(var(--primary)) etc.).
// Shells write these as --brand-h/s/l so CSS can derive tints from the hue.
export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { h: 330, s: 100, l: 56 }; // Gainly pink
  const n = parseInt(m[1]!, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l: Math.round(l * 100) };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 60 * (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  if (h < 0) h += 360;
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function setBrandVars(root: HTMLElement, accent: string) {
  const { h, s, l } = hexToHsl(accent);
  root.style.setProperty("--brand-accent", accent);
  root.style.setProperty("--brand-h", String(h));
  root.style.setProperty("--brand-s", `${s}%`);
  root.style.setProperty("--brand-l", `${l}%`);
}

export function clearBrandVars(root: HTMLElement) {
  for (const v of ["--brand-accent", "--brand-h", "--brand-s", "--brand-l"]) {
    root.style.removeProperty(v);
  }
}
export const DEFAULT_LOGO = "/LOGO_gainly.png";

export function coachLogoUrl(logoPath: string | null): string | null {
  if (!logoPath) return null;
  if (logoPath.startsWith("/")) return encodeURI(logoPath);
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/coach-logos/${logoPath}`;
}

export function resolveCoachTheme(row: {
  co_brand_enabled?: boolean | null;
  co_brand_label?: string | null;
  brand_color?: string | null;
  logo_path?: string | null;
} | null): CoachTheme {
  if (!row?.co_brand_enabled) {
    return { enabled: false, label: null, accent: DEFAULT_ACCENT, logoUrl: DEFAULT_LOGO };
  }
  return {
    enabled: true,
    label: row.co_brand_label ?? null,
    accent: row.brand_color ?? DEFAULT_ACCENT,
    logoUrl: coachLogoUrl(row.logo_path ?? null) ?? DEFAULT_LOGO,
  };
}
