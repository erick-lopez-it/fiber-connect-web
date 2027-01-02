import { ImageResponse } from "next/og";
import { BUSINESS_LOCATION } from "@/shared/config/business.config";
import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";

export const alt = isPanelOnlyMode()
  ? "Fiber Connect — Panel administrativo"
  : "Fiber Connect — Seguridad y Conectividad";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  if (isPanelOnlyMode()) {
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #06122e 0%, #0e2454 55%, #1d4ed8 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            color: "#93c5fd",
          }}
        >
          <span>Fiber Connect</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Fiber Connect — Panel administrativo
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", maxWidth: "820px" }}>
            Acceso restringido a personal autorizado.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            fontSize: 22,
            color: "#94a3b8",
          }}
        >
          <span>fiberconnect.com.ar</span>
        </div>
      </div>,
      size,
    );
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px",
        background:
          "linear-gradient(135deg, #06122e 0%, #0e2454 55%, #1d4ed8 100%)",
        color: "#f8fafc",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          color: "#93c5fd",
        }}
      >
        <span>Fiber Connect</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
            maxWidth: "960px",
          }}
        >
          Seguridad electrónica, fibra óptica e internet satelital
        </div>
        <div style={{ fontSize: 28, color: "#cbd5e1", maxWidth: "820px" }}>
          Instalación profesional, equipamiento de red y soporte técnico
          garantizado.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 22,
          color: "#94a3b8",
        }}
      >
        <span>{BUSINESS_LOCATION}</span>
        <span>fiberconnect.com.ar</span>
      </div>
    </div>,
    size,
  );
}
