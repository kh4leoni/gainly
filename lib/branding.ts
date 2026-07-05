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
