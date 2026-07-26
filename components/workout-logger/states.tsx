"use client";

// Non-logging states shared by both loggers: workout missing, first-load
// skeleton, and the post-workout celebration.

import { useRouter } from "next/navigation";

export function WorkoutMissing() {
  const router = useRouter();
  return (
    <div className="client-app" style={{ padding: "60px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 32, opacity: 0.4, marginBottom: 12 }}>🏋️</div>
      <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Treeniä ei löytynyt</h2>
      <p style={{ fontSize: 13, color: "var(--c-text-muted)", maxWidth: 280, margin: "0 auto 20px", lineHeight: 1.5 }}>
        Tämä treeni ei ole enää käytettävissä. Mene takaisin etusivulle ja avaa
        ohjelma uudelleen.
      </p>
      <button
        type="button"
        onClick={() => router.replace("/client/dashboard")}
        style={{
          padding: "10px 18px",
          borderRadius: "var(--r-md)",
          background: "var(--c-pink)",
          color: "var(--c-pink-fg, #fff)",
          border: "none",
          fontSize: 13,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Takaisin etusivulle
      </button>
    </div>
  );
}

export function WorkoutSkeleton() {
  return (
    <div className="client-app" style={{ padding: "20px 16px" }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ height: 90, borderRadius: "var(--r-lg)", background: "var(--c-surface)", marginBottom: 12, opacity: 0.4 }} />
      ))}
    </div>
  );
}

export function WorkoutCelebration({ dayName, onEdit }: { dayName: string; onEdit: () => void }) {
  const router = useRouter();
  return (
    <div className="client-app" style={{
      flex: 1, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "32px 24px", textAlign: "center",
    }}>
      <style>{`
        @keyframes trophy-pop {
          0%   { transform: scale(0) rotate(-15deg); opacity: 0; }
          60%  { transform: scale(1.25) rotate(8deg); opacity: 1; }
          80%  { transform: scale(0.92) rotate(-4deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        @keyframes celebrate-fade-up {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ring-pulse {
          0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--c-success) 50%, transparent); }
          50%       { box-shadow: 0 0 0 18px color-mix(in srgb, var(--c-success) 0%, transparent); }
        }
      `}</style>

      {/* Heading */}
      <div style={{
        fontSize: 30, fontWeight: 900, letterSpacing: "-0.6px", marginBottom: 8,
        animation: "celebrate-fade-up 0.4s ease both 0.3s",
        opacity: 0,
      }}>
        Hyvin tehty!
      </div>

      {/* Workout name */}
      <div style={{
        fontSize: 15, color: "var(--c-text-muted)", marginBottom: 8, fontWeight: 600,
        animation: "celebrate-fade-up 0.4s ease both 0.45s",
        opacity: 0,
      }}>
        {dayName} suoritettu ✓
      </div>

      {/* Sub-text */}
      <div style={{
        fontSize: 13, color: "var(--c-text-subtle)", marginBottom: 40,
        lineHeight: 1.65, maxWidth: 260,
        animation: "celebrate-fade-up 0.4s ease both 0.55s",
        opacity: 0,
      }}>
        Jokainen treeni vie sinut lähemmäs tavoitettasi. Nyt ansaitset levon.
      </div>

      {/* CTA */}
      <div style={{
        width: "100%", maxWidth: 320,
        animation: "celebrate-fade-up 0.4s ease both 0.65s",
        opacity: 0,
      }}>
        <button
          onClick={() => router.push("/client/dashboard")}
          style={{
            width: "100%", padding: "16px",
            borderRadius: "var(--r-lg)", border: "none",
            background: "var(--c-green)",
            color: "#fff", fontSize: 16, fontWeight: 800,
            cursor: "pointer", fontFamily: "inherit",
            animation: "ring-pulse 2s ease-in-out 1.2s infinite",
            letterSpacing: "-0.2px",
          }}
        >
          Jatka →
        </button>
        <button
          onClick={onEdit}
          style={{
            width: "100%", marginTop: 12, padding: "13px",
            borderRadius: "var(--r-lg)", border: "none",
            background: "var(--c-surface2)",
            color: "var(--c-text-muted)", fontSize: 14, fontWeight: 600,
            cursor: "pointer", fontFamily: "inherit",
          }}
        >
          Muokkaa sarjoja
        </button>
      </div>
    </div>
  );
}
