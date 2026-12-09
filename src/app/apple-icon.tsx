import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#12382F",
          borderRadius: 34,
          padding: 12,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "2px solid rgba(196, 168, 117, 0.45)",
            borderRadius: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 6,
            }}
          >
            <span
              style={{
                fontFamily: "Georgia, serif",
                fontSize: 112,
                fontWeight: 600,
                color: "#F4F1EA",
                lineHeight: 1,
                marginTop: -12,
              }}
            >
              a
            </span>
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: "#C4A875",
                marginBottom: 8,
              }}
            />
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
