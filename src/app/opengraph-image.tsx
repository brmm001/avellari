import { ImageResponse } from "next/og";

export const alt = "Avellari — Antecipação de Plantões e Honorários Médicos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B241E",
          color: "#F4F1EA",
          padding: "64px 72px",
          border: "16px solid #12382F",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              fontFamily: "Georgia, serif",
              fontSize: 44,
              fontWeight: 600,
              letterSpacing: "0.06em",
              color: "#F4F1EA",
            }}
          >
            avellari
          </span>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              backgroundColor: "#C4A875",
              marginTop: 14,
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span
            style={{
              fontSize: 18,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#C4A875",
            }}
          >
            Inteligência financeira para médicos
          </span>
          <span
            style={{
              fontFamily: "Georgia, serif",
              fontSize: 64,
              fontWeight: 600,
              lineHeight: 1.08,
              color: "#FFFFFF",
              maxWidth: 960,
            }}
          >
            Antecipe seus plantões médicos e receba antes.
          </span>
          <span
            style={{
              fontSize: 24,
              color: "rgba(244, 241, 234, 0.78)",
              maxWidth: 880,
            }}
          >
            Simule online sem cadastro prévio. Seu trabalho. Seu dinheiro. Seu tempo.
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(196, 168, 117, 0.35)",
            paddingTop: 22,
            fontSize: 18,
            color: "#C4A875",
          }}
        >
          <span>Entrou. Simulou. Solicitou.</span>
          <span>avellari.com.br</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
