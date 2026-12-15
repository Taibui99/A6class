import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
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
          background: "linear-gradient(135deg, #F472B6 0%, #FB7185 52%, #38BDF8 100%)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 16,
            width: 42,
            height: 42,
            borderRadius: 9999,
            background: "rgba(253, 224, 71, 0.55)",
          }}
        />
        <span
          style={{
            fontSize: 82,
            fontWeight: 900,
            color: "#FFFFFF",
            letterSpacing: -4,
          }}
        >
          A6
        </span>
      </div>
    ),
    size
  );
}
