import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { MinigameHubClient } from "./minigame-hub-client";

export const dynamic = "force-dynamic";

export default async function GameDutiesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MinigameHubClient
      fullName={user.fullName}
      avatarUrl={user.avatarUrl}
      isTeacher={isStaff(user.role)}
    />
  );
}
