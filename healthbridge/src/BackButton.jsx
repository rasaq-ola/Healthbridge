// ─── Shared BackButton component ──────────────────────────────────
// Import this in any page: import BackButton from "./BackButton";

export default function BackButton({ color = "#6B7280" }) {
  const canGoBack = window.history.length > 1;
  if (!canGoBack) return null;
  return (
    <button
      onClick={() => window.history.back()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        background: "none",
        border: "none",
        cursor: "pointer",
        color,
        fontSize: 13,
        fontWeight: 500,
        fontFamily: "inherit",
        padding: 0,
        marginBottom: 16,
      }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M10 3L5 8l5 5" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      Back
    </button>
  );
}