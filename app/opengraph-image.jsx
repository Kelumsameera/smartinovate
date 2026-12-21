import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { site } from "./lib/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social-sharing image, generated at build time from the brand mark. */
export default async function OpengraphImage() {
  const mark = await readFile(join(process.cwd(), "public/brand/logo-mark.png"));
  const markSrc = `data:image/png;base64,${mark.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #111827 0%, #1f2937 60%, #111827 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 28, letterSpacing: 6, color: "#00BFE7", textTransform: "uppercase" }}>
            {site.tagline}
          </div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 800, marginTop: 18 }}>
            Smart<span style={{ color: "#00B86B" }}>Innovate</span>
          </div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 24, color: "#c9d6e8", lineHeight: 1.35, maxWidth: 720 }}>
            Software · Websites · Mobile Apps · ERP · IoT · Industrial Automation
          </div>
          <div style={{ display: "flex", marginTop: 40, height: 6, width: 220, background: "linear-gradient(90deg,#00BFE7,#70D600)", borderRadius: 3 }} />
        </div>
        <div style={{ display: "flex", background: "white", borderRadius: 40, padding: 36 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={markSrc} width={230} height={297} alt="" />
        </div>
      </div>
    ),
    size
  );
}
