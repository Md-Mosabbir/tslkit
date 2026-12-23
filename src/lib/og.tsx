/** Shared layout for the generated Open Graph images (next/og, Satori). */
import { ImageResponse } from "next/og";
import { SITE } from "./site";

export const OG_SIZE = { width: 1200, height: 630 };

function Mark({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ color }}>
      <path
        d="M16 2.5 27.7 9.25 16 16 4.3 9.25Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M4.3 9.25 16 16v13.5L4.3 22.75Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M27.7 9.25 16 16v13.5l11.7-6.75Z"
        fill="currentColor"
        fillOpacity="0.4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="9.25" r="2.4" fill="currentColor" />
    </svg>
  );
}

export function ogImage({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#ffffff",
        color: "#111111",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40, fontWeight: 700 }}>
        <Mark size={56} color="#111111" />
        {SITE.name}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 28, color: "#737373", textTransform: "uppercase", letterSpacing: 2 }}>{eyebrow}</div>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
        <div style={{ fontSize: 32, lineHeight: 1.35, color: "#404040", maxWidth: 960 }}>{description}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#737373" }}>
        <span>{SITE.url.replace("https://", "")}</span>
        <span>three.js · TSL · WebGPU</span>
      </div>
    </div>,
    OG_SIZE,
  );
}

/** Square logo tile for apple-icon and the web manifest. */
export function iconImage(size: number) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#111111",
      }}
    >
      <Mark size={Math.round(size * 0.66)} color="#ffffff" />
    </div>,
    { width: size, height: size },
  );
}
