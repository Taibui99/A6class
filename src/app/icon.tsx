import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function AppIcon() {
  const logoBuf = readFileSync(join(process.cwd(), "public", "logo-a6.jpg"));
  const dataUri = `data:image/jpeg;base64,${logoBuf.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          borderRadius: 112,
          overflow: "hidden",
        }}
      >
        <img
          src={dataUri}
          alt="A6Class"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    ),
    size
  );
}
