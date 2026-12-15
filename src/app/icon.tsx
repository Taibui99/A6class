import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function AppIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 112,
          background: "linear-gradient(135deg, #F472B6 0%, #FB7185 52%, #38BDF8 100%)",
          position: "relative",
        }}
      >
        {/* Soft Butter-Yellow highlight orb */}
        <div
          style={{
            position: "absolute",
            top: 36,
            right: 44,
            width: 112,
            height: 112,
            borderRadius: 9999,
            background: "rgba(253, 224, 71, 0.55)",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
          }}
        >
          <span
            style={{
              fontSize: 220,
              fontWeight: 900,
              letterSpacing: -10,
              lineHeight: 1,
            }}
          >
            A6
          </span>
          <span
            style={{
              marginTop: 8,
              fontSize: 42,
              fontWeight: 700,
              letterSpacing: 6,
              opacity: 0.92,
            }}
          >
            12A6
          </span>
        </div>
      </div>
    ),
    size
  );
}
