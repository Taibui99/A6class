import { notFound, redirect } from "next/navigation";
import { decryptShareToken } from "@/lib/security/share-crypto";

export const dynamic = "force-dynamic";

/**
 * Legacy /share/[id] route is locked down against raw DB ID enumeration.
 * Only valid AES-256-GCM encrypted tokens are accepted and redirected to /s/[token].
 */
export default async function LegacySharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decrypted = decryptShareToken(id);
  if (!decrypted) {
    notFound();
  }
  redirect(`/s/${encodeURIComponent(id)}`);
}
