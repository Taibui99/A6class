import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptMediaBuffer } from "@/lib/security/share-crypto";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return new NextResponse("Not found", { status: 404 });
  }

  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { mime: true, data: true },
  });

  if (!asset) {
    return new NextResponse("Not found", { status: 404 });
  }

  const plain = decryptMediaBuffer(Buffer.from(asset.data));
  if (!plain) {
    return new NextResponse("Corrupted media", { status: 500 });
  }

  return new NextResponse(new Uint8Array(plain), {
    status: 200,
    headers: {
      "Content-Type": asset.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
